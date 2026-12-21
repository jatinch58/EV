// Tiny in-memory rate limiter (per IP + route group). Fine for one server instance.
export function limit({ windowMs = 60_000, max = 20 } = {}) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now();
    const k = req.ip;
    const h = hits.get(k);
    if (!h || h.reset < now) { hits.set(k, { n: 1, reset: now + windowMs }); return next(); }
    if (++h.n > max) return res.status(429).json({ error: 'Too many requests, please try again in a minute' });
    next();
  };
}
