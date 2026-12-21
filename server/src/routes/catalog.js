import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { getSettings } from '../lib/settings.js';
import { publicProduct } from '../lib/product.js';
import { limit } from '../middleware/limit.js';

const r = Router();
const inc = { category: { select: { id: true, name: true, slug: true } } };

r.get('/settings', async (_req, res) => res.json(await getSettings()));

// Categories with live product count and price range (for "17 items · ₹115–₹390").
r.get('/categories', async (_req, res) => {
  const [cats, agg] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    prisma.product.groupBy({ by: ['categoryId'], where: { active: true }, _count: { _all: true }, _min: { price: true }, _max: { price: true } }),
  ]);
  const m = new Map(agg.map((a) => [a.categoryId, a]));
  res.json(cats.map((c) => {
    const a = m.get(c.id);
    return { ...c, count: a?._count._all || 0, minPrice: a?._min.price ?? null, maxPrice: a?._max.price ?? null };
  }));
});

// GET /products?category=slug&q=text&tag=x&popular=1&inStock=1&minPrice=&maxPrice=&sort=popular|new|price_asc|price_desc&page=1&limit=24
r.get('/products', async (req, res) => {
  const { category, q, tag, popular, inStock, minPrice, maxPrice, sort = 'popular' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(60, Number(req.query.limit) || 24);
  const where = { active: true };
  if (category) where.category = { slug: String(category) };
  if (q) {
    const t = String(q).trim();
    where.OR = [
      { name: { contains: t, mode: 'insensitive' } },
      { description: { contains: t, mode: 'insensitive' } },
      { category: { name: { contains: t, mode: 'insensitive' } } },
      { tags: { has: t.toLowerCase() } },
    ];
  }
  if (tag) where.tags = { has: String(tag) };
  if (popular) where.popular = true;
  if (inStock) where.stock = { gt: 0 };
  if (minPrice || maxPrice) where.price = { ...(minPrice && { gte: Number(minPrice) }), ...(maxPrice && { lte: Number(maxPrice) }) };
  const orderBy = ({
    popular: [{ popular: 'desc' }, { createdAt: 'desc' }],
    new: [{ createdAt: 'desc' }],
    price_asc: [{ price: 'asc' }],
    price_desc: [{ price: 'desc' }],
  })[sort] || [{ popular: 'desc' }, { createdAt: 'desc' }];
  const [items, total, range] = await Promise.all([
    prisma.product.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, include: inc }),
    prisma.product.count({ where }),
    prisma.product.aggregate({ where, _min: { price: true }, _max: { price: true } }),
  ]);
  res.json({ items: items.map(publicProduct), total, page, pages: Math.ceil(total / limit), range: { min: range._min.price, max: range._max.price } });
});

r.get('/products/:slug', async (req, res) => {
  const p = await prisma.product.findUnique({ where: { slug: req.params.slug }, include: inc });
  if (!p || !p.active) return res.status(404).json({ error: 'Product not found' });
  const related = await prisma.product.findMany({
    where: { active: true, categoryId: p.categoryId, id: { not: p.id } },
    orderBy: [{ popular: 'desc' }, { id: 'desc' }], take: 6, include: inc,
  });
  res.json({ ...publicProduct(p), related: related.map(publicProduct) });
});

// Homepage in one call: popular parts + a few product rows per category.
r.get('/home', async (_req, res) => {
  const [popular, top] = await Promise.all([
    prisma.product.findMany({ where: { active: true, popular: true }, orderBy: { id: 'desc' }, take: 8, include: inc }),
    prisma.product.groupBy({ by: ['categoryId'], where: { active: true }, _count: { _all: true }, orderBy: { _count: { categoryId: 'desc' } }, take: 4 }),
  ]);
  const sections = await Promise.all(top.map(async (t) => {
    const category = await prisma.category.findUnique({ where: { id: t.categoryId } });
    const items = await prisma.product.findMany({ where: { active: true, categoryId: t.categoryId }, orderBy: [{ popular: 'desc' }, { id: 'desc' }], take: 4, include: inc });
    return { category, count: t._count._all, items: items.map(publicProduct) };
  }));
  res.json({ popular: popular.map(publicProduct), sections });
});

// Startup kits (bundles of products) with live prices.
export async function loadKits(where = { active: true }) {
  const kits = await prisma.kit.findMany({ where, orderBy: [{ position: 'asc' }, { id: 'asc' }] });
  const ids = [...new Set(kits.flatMap((k) => (k.items || []).map((i) => i.productId)))];
  const prods = await prisma.product.findMany({ where: { id: { in: ids } } });
  const byId = new Map(prods.map((p) => [p.id, p]));
  return kits.map((k) => {
    const items = (k.items || []).map((i) => {
      const p = byId.get(i.productId);
      return p && p.active ? { productId: p.id, qty: i.qty, name: p.name, slug: p.slug, image: p.image, unit: p.unit, price: p.price, minQty: p.minQty, packSize: p.packSize } : null;
    }).filter(Boolean);
    return { ...k, items, total: items.reduce((s, i) => s + i.price * i.qty, 0) };
  });
}
r.get('/kits', async (_req, res) => res.json((await loadKits()).filter((k) => k.items.length)));

// Re-price / re-check a saved cart. Never exposes exact stock.
r.post('/cart/validate', async (req, res) => {
  const p = z.object({ items: z.array(z.object({ id: z.number().int(), qty: z.number().int().min(0) })).max(200) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid cart' });
  const prods = await prisma.product.findMany({ where: { id: { in: p.data.items.map((i) => i.id) } } });
  res.json(p.data.items.map((i) => {
    const x = prods.find((y) => y.id === i.id);
    if (!x || !x.active) return { id: i.id, gone: true };
    return { id: x.id, slug: x.slug, name: x.name, price: x.price, unit: x.unit, minQty: x.minQty, packSize: x.packSize, image: x.image, available: x.stock >= Math.max(i.qty, 1) };
  }));
});

// Contact + complaint form
r.post('/enquiries', limit({ max: 8 }), async (req, res) => {
  const p = z.object({
    type: z.enum(['CONTACT', 'COMPLAINT']).default('CONTACT'),
    name: z.string().trim().min(2).max(80), phone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/),
    orderId: z.number().int().positive().optional(), message: z.string().trim().min(5).max(2000),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Please fill name, a valid phone number and a message' });
  await prisma.enquiry.create({ data: p.data });
  res.status(201).json({ ok: true });
});

export default r;
