import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
const MIN_ORDER = 5000; // wholesale minimum, same as reference site

const schema = z.object({
  name: z.string().min(2), phone: z.string().min(10), address: z.string().min(5),
  city: z.string().min(2), pincode: z.string().min(6), note: z.string().optional(),
  items: z.array(z.object({ productId: z.number().int(), qty: z.number().int().positive() })).min(1),
});

r.post('/', requireAuth, async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid order details' });
  const { items, ...info } = p.data;
  try {
    const order = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({ where: { id: { in: items.map((i) => i.productId) }, active: true } });
      const lines = items.map((i) => {
        const pr = products.find((x) => x.id === i.productId);
        if (!pr) throw new Error('A product is no longer available');
        if (i.qty < pr.minQty) throw new Error(`${pr.name}: minimum quantity is ${pr.minQty}`);
        if (i.qty > pr.stock) throw new Error(`${pr.name}: only ${pr.stock} in stock`);
        return { productId: pr.id, name: pr.name, price: pr.price, qty: i.qty };
      });
      const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
      if (total < MIN_ORDER) throw new Error(`Minimum order is ₹${MIN_ORDER}`);
      for (const l of lines) await tx.product.update({ where: { id: l.productId }, data: { stock: { decrement: l.qty } } });
      return tx.order.create({ data: { ...info, userId: req.user.id, total, items: { create: lines } }, include: { items: true } });
    });
    res.status(201).json(order);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

r.get('/mine', requireAuth, async (req, res) => {
  res.json(await prisma.order.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, include: { items: true } }));
});

export default r;
