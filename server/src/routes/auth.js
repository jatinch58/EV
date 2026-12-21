import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { limit } from '../middleware/limit.js';

const r = Router();
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });
const strict = limit({ windowMs: 60_000, max: 10 }); // slows down password guessing

r.post('/register', strict, async (req, res) => {
  const p = z.object({
    name: z.string().trim().min(2), email: z.string().trim().toLowerCase().email(),
    phone: z.string().trim().optional(), password: z.string().min(6),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Please enter your name, a valid email and a password of at least 6 characters' });
  const exists = await prisma.user.findUnique({ where: { email: p.data.email } });
  if (exists) return res.status(409).json({ error: 'Email already registered' });
  const user = await prisma.user.create({
    data: { ...p.data, password: await bcrypt.hash(p.data.password, 10) },
  });
  res.status(201).json({ token: signToken(user), user: pub(user) });
});

r.post('/login', strict, async (req, res) => {
  const { email, password } = req.body || {};
  const user = await prisma.user.findUnique({ where: { email: String(email || '').trim().toLowerCase() } });
  if (!user || !(await bcrypt.compare(String(password || ''), user.password)))
    return res.status(401).json({ error: 'Wrong email or password' });
  if (!user.active) return res.status(403).json({ error: 'This account is blocked. Please contact us.' });
  res.json({ token: signToken(user), user: pub(user) });
});

r.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(pub(user));
});

export default r;
