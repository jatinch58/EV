import { Router } from 'express';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { DEFAULTS, getSettings } from '../lib/settings.js';
import { slugify, uniqueSlug } from '../lib/product.js';
import { changeStatus } from '../lib/orders.js';
import { loadKits } from './catalog.js';

const r = Router();
r.use(requireAdmin);

const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
const page = (req, def = 20) => ({ page: Math.max(1, Number(req.query.page) || 1), limit: Math.min(1000, Math.max(1, Number(req.query.limit) || def)) });
const img = z.string().max(500).regex(/^(https?:\/\/|\/uploads\/)/, 'Image must be a link or an uploaded file');

/* ---------- image upload (raw body, no extra dependency) ---------- */
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
r.post('/upload', express.raw({ type: Object.keys(EXT), limit: '4mb' }), (req, res) => {
  const ext = EXT[req.headers['content-type']?.split(';')[0]];
  if (!ext || !Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'Upload a JPG, PNG or WebP image up to 4 MB' });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), req.body);
  res.status(201).json({ url: `/uploads/${name}` });
});

/* ---------- dashboard ---------- */
r.get('/stats', async (_req, res) => {
  const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - 13);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const live = { status: { not: 'CANCELLED' } };
  const [products, orders, users, revenue, pending, ordersToday, outOfStock, recent, low, top, topUsers] = await Promise.all([
    prisma.product.count(), prisma.order.count(), prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.order.aggregate({ _sum: { total: true }, where: live }),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.product.count({ where: { active: true, stock: 0 } }),
    prisma.order.findMany({ where: { ...live, createdAt: { gte: since } }, select: { total: true, createdAt: true } }),
    prisma.product.findMany({ where: { active: true, stock: { gt: 0, lte: 20 } }, orderBy: { stock: 'asc' }, take: 8, select: { id: true, name: true, stock: true, unit: true } }),
    prisma.orderItem.groupBy({ by: ['productId', 'name'], where: { order: live }, _sum: { qty: true, price: true }, orderBy: { _sum: { qty: 'desc' } }, take: 5 }),
    prisma.order.groupBy({ by: ['phone', 'name'], where: live, _sum: { total: true }, _count: { _all: true }, orderBy: { _sum: { total: 'desc' } }, take: 5 }),
  ]);
  const days = [];
  for (let i = 0; i < 14; i++) { const d = new Date(since); d.setDate(d.getDate() + i); days.push({ date: d.toISOString().slice(0, 10), key: d.toDateString(), total: 0, orders: 0 }); }
  for (const o of recent) { const d = days.find((x) => x.key === o.createdAt.toDateString()); if (d) { d.total += o.total; d.orders++; } }
  res.json({
    products, orders, users, revenue: revenue._sum.total || 0, pending, ordersToday, outOfStock,
    series: days.map(({ key, ...d }) => d), lowStock: low,
    topProducts: top.map((t) => ({ productId: t.productId, name: t.name, qty: t._sum.qty })),
    topCustomers: topUsers.map((t) => ({ name: t.name, phone: t.phone, orders: t._count._all, total: t._sum.total })),
  });
});

/* ---------- products ---------- */
const productSchema = z.object({
  name: z.string().trim().min(2), description: z.string().optional().nullable(),
  price: z.number().int().positive(), unit: z.string().trim().min(1).default('PCS'),
  minQty: z.number().int().positive().default(1), packSize: z.number().int().positive().default(1),
  stock: z.number().int().min(0).default(0),
  image: img.optional().nullable().or(z.literal('').transform(() => null)),
  images: z.array(img).max(8).default([]),
  tags: z.array(z.string()).default([]), popular: z.boolean().default(false), active: z.boolean().default(true),
  categoryId: z.number().int(),
});

r.get('/products', async (req, res) => {
  const { q, category, status, sort = 'new' } = req.query;
  const { page: pg, limit } = page(req);
  const where = {};
  if (q) where.OR = [{ name: { contains: String(q), mode: 'insensitive' } }, { slug: { contains: String(q), mode: 'insensitive' } }];
  if (category) where.categoryId = Number(category);
  if (status === 'active') where.active = true;
  if (status === 'hidden') where.active = false;
  if (status === 'low') Object.assign(where, { stock: { gt: 0, lte: 20 } });
  if (status === 'out') where.stock = 0;
  const orderBy = ({ new: { id: 'desc' }, name: { name: 'asc' }, price_asc: { price: 'asc' }, price_desc: { price: 'desc' }, stock: { stock: 'asc' } })[sort] || { id: 'desc' };
  const [items, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy, skip: (pg - 1) * limit, take: limit, include: { category: true } }),
    prisma.product.count({ where }),
  ]);
  res.json({ items, total, page: pg, pages: Math.ceil(total / limit) });
});

r.post('/products', async (req, res) => {
  const p = productSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || 'Invalid product' });
  res.status(201).json(await prisma.product.create({ data: { ...p.data, slug: await uniqueSlug(prisma, p.data.name) } }));
});

// bulk actions: { ids, patch:{active?,popular?}, pricePercent? }
r.post('/products/bulk', async (req, res) => {
  const p = z.object({
    ids: z.array(z.number().int()).min(1).max(1000),
    patch: z.object({ active: z.boolean().optional(), popular: z.boolean().optional() }).optional(),
    pricePercent: z.number().min(-90).max(500).optional(),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid bulk request' });
  const { ids, patch, pricePercent } = p.data;
  await prisma.$transaction(async (tx) => {
    if (patch && Object.keys(patch).length) await tx.product.updateMany({ where: { id: { in: ids } }, data: patch });
    if (pricePercent) {
      const rows = await tx.product.findMany({ where: { id: { in: ids } }, select: { id: true, price: true } });
      for (const x of rows) await tx.product.update({ where: { id: x.id }, data: { price: Math.max(1, Math.round(x.price * (1 + pricePercent / 100))) } });
    }
  });
  res.json({ ok: true, count: ids.length });
});

// CSV import: rows are matched by product name (case-insensitive); unknown categories are created.
r.post('/products/import', async (req, res) => {
  const p = z.object({ rows: z.array(z.record(z.string(), z.any())).min(1).max(2000) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'No rows to import' });
  let created = 0, updated = 0; const errors = [];
  for (const [n, row] of p.data.rows.entries()) {
    try {
      const name = String(row.name || '').trim(); const catName = String(row.category || '').trim();
      if (!name || !catName) throw new Error('name and category are required');
      const price = Math.round(Number(row.price)); if (!(price > 0)) throw new Error('price must be a positive number');
      const category = await prisma.category.upsert({ where: { slug: slugify(catName) }, update: {}, create: { name: catName, slug: slugify(catName) } });
      const num = (v, d) => (v === '' || v == null || Number.isNaN(Number(v)) ? d : Math.max(0, Math.round(Number(v))));
      const bool = (v) => ['1', 'true', 'yes', 'y'].includes(String(v).trim().toLowerCase());
      const data = {
        name, price, categoryId: category.id, unit: String(row.unit || 'PCS').trim() || 'PCS',
        minQty: Math.max(1, num(row.minQty, 1)), packSize: Math.max(1, num(row.packSize, 1)), stock: num(row.stock, 0),
        popular: bool(row.popular), active: row.active === '' || row.active == null ? true : bool(row.active),
        description: String(row.description || '').trim() || null,
        image: /^(https?:\/\/|\/uploads\/)/.test(String(row.image || '')) ? String(row.image) : null,
        tags: String(row.tags || '').split(/[,;|]/).map((t) => t.trim().toLowerCase()).filter(Boolean),
      };
      const existing = await prisma.product.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } });
      if (existing) { await prisma.product.update({ where: { id: existing.id }, data }); updated++; }
      else { await prisma.product.create({ data: { ...data, slug: await uniqueSlug(prisma, name) } }); created++; }
    } catch (e) { errors.push(`Row ${n + 2}: ${e.message}`); }
  }
  res.json({ created, updated, errors: errors.slice(0, 50) });
});

r.put('/products/:id', async (req, res) => {
  const id = Number(req.params.id);
  const p = productSchema.partial().safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || 'Invalid product' });
  const data = { ...p.data };
  const cur = await prisma.product.findUnique({ where: { id } });
  if (!cur) return res.status(404).json({ error: 'Product not found' });
  if (data.name && data.name !== cur.name) data.slug = await uniqueSlug(prisma, data.name, id);
  res.json(await prisma.product.update({ where: { id }, data }));
});

r.delete('/products/:id', async (req, res) => {
  // soft delete keeps order history intact
  await prisma.product.update({ where: { id: Number(req.params.id) }, data: { active: false } });
  res.status(204).end();
});

/* ---------- categories ---------- */
const catSchema = z.object({ name: z.string().trim().min(2), image: img.optional().nullable().or(z.literal('').transform(() => null)) });

r.get('/categories', async (_req, res) => {
  const cats = await prisma.category.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: true } } } });
  res.json(cats.map(({ _count, ...c }) => ({ ...c, products: _count.products })));
});
r.post('/categories', async (req, res) => {
  const p = catSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid category' });
  try { res.status(201).json(await prisma.category.create({ data: { ...p.data, slug: slugify(p.data.name) } })); }
  catch { res.status(409).json({ error: 'A category with this name already exists' }); }
});
r.put('/categories/:id', async (req, res) => {
  const p = catSchema.partial().safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid category' });
  try { res.json(await prisma.category.update({ where: { id: Number(req.params.id) }, data: { ...p.data, ...(p.data.name && { slug: slugify(p.data.name) }) } })); }
  catch { res.status(409).json({ error: 'A category with this name already exists' }); }
});
r.delete('/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (await prisma.product.count({ where: { categoryId: id } })) return res.status(409).json({ error: 'Move or delete the products in this category first' });
  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});

/* ---------- orders ---------- */
r.get('/orders', async (req, res) => {
  const { q, status, from, to } = req.query;
  const { page: pg, limit } = page(req);
  const where = {};
  if (status) where.status = String(status);
  if (from || to) where.createdAt = { ...(from && { gte: new Date(`${from}T00:00:00`) }), ...(to && { lte: new Date(`${to}T23:59:59.999`) }) };
  if (q) {
    const t = String(q).trim();
    where.OR = [{ name: { contains: t, mode: 'insensitive' } }, { phone: { contains: t } }, { city: { contains: t, mode: 'insensitive' } }, ...(/^\d+$/.test(t) && t.length < 9 ? [{ id: Number(t) }] : [])];
  }
  const [items, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (pg - 1) * limit, take: limit, include: { items: true, user: { select: { name: true, email: true } } } }),
    prisma.order.count({ where }),
  ]);
  res.json({ items, total, page: pg, pages: Math.ceil(total / limit) });
});

r.patch('/orders/:id', async (req, res) => {
  const p = z.object({
    status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
    adminNote: z.string().max(1000).nullable().optional(), transporter: z.string().max(100).nullable().optional(), trackingNo: z.string().max(100).nullable().optional(),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid order update' });
  const { status, ...extra } = p.data;
  try {
    const cur = await prisma.order.findUnique({ where: { id: Number(req.params.id) } });
    if (!cur) return res.status(404).json({ error: 'Order not found' });
    res.json(await changeStatus(cur.id, status || cur.status, extra));
  } catch (e) { res.status(400).json({ error: e.message }); }
});

/* ---------- customers ---------- */
r.get('/users', async (req, res) => {
  const { q, role } = req.query;
  const { page: pg, limit } = page(req);
  const where = {};
  if (role) where.role = String(role);
  if (q) where.OR = [{ name: { contains: String(q), mode: 'insensitive' } }, { email: { contains: String(q), mode: 'insensitive' } }, { phone: { contains: String(q) } }];
  const [users, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { id: 'desc' }, skip: (pg - 1) * limit, take: limit, select: { id: true, name: true, email: true, phone: true, role: true, active: true, createdAt: true } }),
    prisma.user.count({ where }),
  ]);
  const agg = await prisma.order.groupBy({ by: ['userId'], where: { userId: { in: users.map((u) => u.id) }, status: { not: 'CANCELLED' } }, _count: { _all: true }, _sum: { total: true } });
  const m = new Map(agg.map((a) => [a.userId, a]));
  res.json({ items: users.map((u) => ({ ...u, orders: m.get(u.id)?._count._all || 0, spent: m.get(u.id)?._sum.total || 0 })), total, page: pg, pages: Math.ceil(total / limit) });
});

r.patch('/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: "You can't change your own role or block yourself" });
  const p = z.object({ active: z.boolean().optional(), role: z.enum(['CUSTOMER', 'ADMIN']).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid update' });
  const u = await prisma.user.update({ where: { id }, data: p.data });
  res.json({ id: u.id, role: u.role, active: u.active });
});

/* ---------- settings ---------- */
r.get('/settings', async (_req, res) => res.json(await getSettings()));
r.put('/settings', async (req, res) => {
  const body = req.body || {};
  const data = {};
  for (const k of Object.keys(DEFAULTS)) if (k in body) data[k] = String(body[k]).trim().slice(0, 300);
  if ('minOrder' in data && !(Number(data.minOrder) >= 0)) return res.status(400).json({ error: 'Minimum order must be a number' });
  if ('whatsapp' in data) data.whatsapp = data.whatsapp.replace(/\D/g, '');
  await prisma.$transaction(Object.entries(data).map(([key, value]) => prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })));
  res.json(await getSettings());
});

/* ---------- kits ---------- */
const kitSchema = z.object({
  name: z.string().trim().min(2), description: z.string().max(300).optional().nullable(), tone: z.enum(['a', 'b', 'c']).default('a'),
  active: z.boolean().default(true), position: z.number().int().default(0),
  items: z.array(z.object({ productId: z.number().int(), qty: z.number().int().positive() })).min(1).max(100),
});
r.get('/kits', async (_req, res) => res.json(await loadKits({})));
r.post('/kits', async (req, res) => {
  const p = kitSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'A kit needs a name and at least one product' });
  res.status(201).json(await prisma.kit.create({ data: p.data }));
});
r.put('/kits/:id', async (req, res) => {
  const p = kitSchema.partial().safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid kit' });
  res.json(await prisma.kit.update({ where: { id: Number(req.params.id) }, data: p.data }));
});
r.delete('/kits/:id', async (req, res) => { await prisma.kit.delete({ where: { id: Number(req.params.id) } }); res.status(204).end(); });

/* ---------- contact + complaint inbox ---------- */
r.get('/enquiries', async (req, res) => {
  const where = {};
  if (req.query.type) where.type = String(req.query.type);
  if (req.query.open) where.resolved = false;
  res.json(await prisma.enquiry.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 }));
});
r.patch('/enquiries/:id', async (req, res) => {
  res.json(await prisma.enquiry.update({ where: { id: Number(req.params.id) }, data: { resolved: !!req.body?.resolved } }));
});

export default r;
