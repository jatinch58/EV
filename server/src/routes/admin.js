import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const r = Router();
r.use(requireAdmin);

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const productSchema = z.object({
  name: z.string().min(2), description: z.string().optional().nullable(),
  price: z.number().int().positive(), unit: z.string().default('PCS'),
  minQty: z.number().int().positive().default(1), stock: z.number().int().min(0).default(0),
  image: z.string().optional().nullable(), tags: z.array(z.string()).default([]),
  popular: z.boolean().default(false), active: z.boolean().default(true),
  categoryId: z.number().int(),
});

r.get('/stats', async (_req, res) => {
  const [products, orders, users, revenue] = await Promise.all([
    prisma.product.count(), prisma.order.count(), prisma.user.count(),
    prisma.order.aggregate({ _sum: { total: true }, where: { status: { not: 'CANCELLED' } } }),
  ]);
  res.json({ products, orders, users, revenue: revenue._sum.total || 0 });
});

r.get('/products', async (_req, res) => {
  res.json(await prisma.product.findMany({ orderBy: { id: 'desc' }, include: { category: true } }));
});

r.post('/products', async (req, res) => {
  const p = productSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid product', details: p.error.flatten() });
  const slug = `${slugify(p.data.name)}-${Date.now().toString(36)}`;
  res.status(201).json(await prisma.product.create({ data: { ...p.data, slug } }));
});

r.put('/products/:id', async (req, res) => {
  const p = productSchema.partial().safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid product' });
  res.json(await prisma.product.update({ where: { id: Number(req.params.id) }, data: p.data }));
});

r.delete('/products/:id', async (req, res) => {
  // soft delete keeps order history intact
  await prisma.product.update({ where: { id: Number(req.params.id) }, data: { active: false } });
  res.status(204).end();
});

r.post('/categories', async (req, res) => {
  const p = z.object({ name: z.string().min(2), image: z.string().optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid category' });
  res.status(201).json(await prisma.category.create({ data: { ...p.data, slug: slugify(p.data.name) } }));
});

r.get('/orders', async (_req, res) => {
  res.json(await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, include: { items: true, user: { select: { name: true, email: true } } } }));
});

r.patch('/orders/:id', async (req, res) => {
  const p = z.object({ status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid status' });
  res.json(await prisma.order.update({ where: { id: Number(req.params.id) }, data: { status: p.data.status } }));
});

r.get('/users', async (_req, res) => {
  res.json(await prisma.user.findMany({ orderBy: { id: 'desc' }, select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true } }));
});

export default r;
