import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { limit } from '../middleware/limit.js';
import { getMinOrder } from '../lib/settings.js';
import { changeStatus, customerOrder, initialHistory, last10 } from '../lib/orders.js';

const r = Router();

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/, 'Enter a valid phone number'),
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit pincode'),
  gstin: z.string().trim().toUpperCase().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid GSTIN').optional().or(z.literal('')),
  delivery: z.enum(['TRANSPORT', 'PICKUP']).default('TRANSPORT'),
  note: z.string().max(500).optional(),
  items: z.array(z.object({ productId: z.number().int(), qty: z.number().int().positive() })).min(1).max(200),
});

// Guests can order too (userId stays null); logged-in customers get it in "My orders".
r.post('/', limit({ max: 15 }), optionalAuth, async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || 'Invalid order details' });
  const { items, gstin, ...info } = p.data;
  const MIN_ORDER = await getMinOrder();
  try {
    const order = await prisma.$transaction(async (tx) => {
      const merged = new Map();
      for (const i of items) merged.set(i.productId, (merged.get(i.productId) || 0) + i.qty);
      const products = await tx.product.findMany({ where: { id: { in: [...merged.keys()] }, active: true } });
      const lines = [...merged].map(([productId, qty]) => {
        const pr = products.find((x) => x.id === productId);
        if (!pr) throw new Error('A product in your cart is no longer available');
        if (qty < pr.minQty) throw new Error(`${pr.name}: minimum quantity is ${pr.minQty}`);
        if (qty % pr.packSize) throw new Error(`${pr.name}: sold in packs of ${pr.packSize}`);
        return { productId: pr.id, name: pr.name, price: pr.price, qty };
      });
      const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
      if (total < MIN_ORDER) throw new Error(`Minimum order is ₹${MIN_ORDER.toLocaleString('en-IN')}`);
      for (const l of lines) {
        // conditional decrement: safe even if two customers order the last units together
        const done = await tx.product.updateMany({ where: { id: l.productId, stock: { gte: l.qty } }, data: { stock: { decrement: l.qty } } });
        if (!done.count) throw new Error(`${l.name}: not enough stock for ${l.qty}. Please reduce the quantity or contact us.`);
      }
      return tx.order.create({
        data: { ...info, gstin: gstin || null, userId: req.user?.id ?? null, total, history: initialHistory(), items: { create: lines } },
        include: { items: true },
      });
    });
    res.status(201).json(customerOrder(order));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

r.get('/mine', requireAuth, async (req, res) => {
  const list = await prisma.order.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, include: { items: true } });
  res.json(list.map(customerOrder));
});

// Guest tracking: order number + phone used when ordering.
r.post('/track', limit({ max: 12 }), async (req, res) => {
  const p = z.object({ id: z.coerce.number().int().positive(), phone: z.string().min(10) }).safeParse(req.body);
  const o = p.success && await prisma.order.findUnique({ where: { id: p.data.id }, include: { items: true } });
  if (!o || last10(o.phone) !== last10(p.data.phone)) return res.status(404).json({ error: 'No order found for that number and phone' });
  res.json(customerOrder(o));
});

r.get('/:id', requireAuth, async (req, res) => {
  const o = await prisma.order.findUnique({ where: { id: Number(req.params.id) || 0 }, include: { items: true } });
  if (!o || (o.userId !== req.user.id && req.user.role !== 'ADMIN')) return res.status(404).json({ error: 'Order not found' });
  res.json(customerOrder(o));
});

// Customer can cancel while the order is still pending (stock goes back automatically).
r.post('/:id/cancel', limit({ max: 20 }), optionalAuth, async (req, res) => {
  const o = await prisma.order.findUnique({ where: { id: Number(req.params.id) || 0 } });
  const mine = o && req.user && o.userId === req.user.id;
  const guest = o && !req.user && last10(o.phone) === last10(req.body?.phone);
  if (!mine && !guest) return res.status(404).json({ error: 'Order not found' });
  if (o.status !== 'PENDING') return res.status(400).json({ error: 'Only pending orders can be cancelled. Please contact us.' });
  res.json(customerOrder(await changeStatus(o.id, 'CANCELLED')));
});

export default r;
