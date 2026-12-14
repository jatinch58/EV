import { Router } from 'express';
import { prisma } from '../db.js';

const r = Router();

r.get('/categories', async (_req, res) => {
  res.json(await prisma.category.findMany({ orderBy: { name: 'asc' } }));
});

// GET /products?category=slug&q=text&tag=x&popular=1&sort=price_asc&page=1&limit=24
r.get('/products', async (req, res) => {
  const { category, q, tag, popular, sort = 'new' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(60, Number(req.query.limit) || 24);
  const where = { active: true };
  if (category) where.category = { slug: String(category) };
  if (q) where.name = { contains: String(q), mode: 'insensitive' };
  if (tag) where.tags = { has: String(tag) };
  if (popular) where.popular = true;
  const orderBy = { price_asc: { price: 'asc' }, price_desc: { price: 'desc' }, new: { createdAt: 'desc' } }[sort] || { createdAt: 'desc' };
  const [items, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, include: { category: true } }),
    prisma.product.count({ where }),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

r.get('/products/:slug', async (req, res) => {
  const p = await prisma.product.findUnique({ where: { slug: req.params.slug }, include: { category: true } });
  if (!p || !p.active) return res.status(404).json({ error: 'Product not found' });
  res.json(p);
});

export default r;
