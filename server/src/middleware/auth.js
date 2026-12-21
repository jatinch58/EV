import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';

export const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const bearer = (req) => {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
};

// Verifies the token AND re-reads the user, so blocked users / demoted admins lose access immediately.
async function load(req) {
  const token = bearer(req);
  if (!token) return null;
  const t = jwt.verify(token, process.env.JWT_SECRET);
  const u = await prisma.user.findUnique({ where: { id: t.id } });
  if (!u || !u.active) return null;
  return { id: u.id, role: u.role };
}

export async function requireAuth(req, res, next) {
  try {
    if (!bearer(req)) return res.status(401).json({ error: 'Login required' });
    req.user = await load(req);
    if (!req.user) return res.status(401).json({ error: 'Invalid, expired or blocked account' });
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Attaches req.user when a valid token is present, but never rejects (guest checkout).
export async function optionalAuth(req, _res, next) {
  try { req.user = await load(req); } catch { req.user = null; }
  next();
}

export async function requireAdmin(req, res, next) {
  await requireAuth(req, res, () => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });
    next();
  });
}
