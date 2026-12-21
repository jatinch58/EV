import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, startQty } from './api';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const DEFAULT_SETTINGS = {
  minOrder: '5000', phone1: '9289991920', phone2: '9211652030', whatsapp: '919289991920', address: 'Karol Bagh, New Delhi',
  mapUrl: '', reviewUrl: '', catalogUrl: '', hours: 'Tuesday – Sunday: 10:00 AM – 8:00 PM (Monday off)', announcement: 'Wholesale only · Pan-India dispatch',
};

const readCart = () => { try { const c = JSON.parse(localStorage.getItem('cart') || '[]'); return Array.isArray(c) ? c : []; } catch { return []; } };
const fixQty = (q, p) => { const step = p.packSize || 1; return Math.max(startQty(p), Math.ceil((Number(q) || 0) / step) * step); };

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(readCart);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [issues, setIssues] = useState({}); // id → {type:'gone'|'oos'|'price', from?}
  const timer = useRef();
  const cartRef = useRef(cart);
  useEffect(() => { cartRef.current = cart; }, [cart]);

  const dismissToast = () => { clearTimeout(timer.current); setToast((t) => t && { ...t, show: false }); };
  const notify = useCallback((t, ms = 3200) => {
    clearTimeout(timer.current);
    setToast({ key: Date.now(), show: true, ms, ...t });
    timer.current = setTimeout(() => setToast((x) => x && { ...x, show: false }), ms);
  }, []);

  useEffect(() => { try { localStorage.setItem('cart', JSON.stringify(cart)); } catch { /* storage full or blocked */ } }, [cart]);
  useEffect(() => {
    api('/settings').then((s) => setSettings({ ...DEFAULT_SETTINGS, ...s })).catch(() => {});
    if (!localStorage.getItem('token')) return setReady(true);
    api('/auth/me').then(setUser).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);

  const login = (token, u) => { localStorage.setItem('token', token); setUser(u); };
  const logout = () => { localStorage.removeItem('token'); setUser(null); };

  // Re-check prices / availability of whatever is in the cart against the server.
  const revalidate = useCallback(async () => {
    const cur = cartRef.current;
    if (!cur.length) return setIssues({});
    try {
      const res = await api('/cart/validate', { method: 'POST', body: { items: cur.map((c) => ({ id: c.id, qty: Number(c.qty) || 0 })) } });
      const found = {};
      const next = [];
      for (const c of cur) {
        const s = res.find((x) => x.id === c.id);
        if (!s || s.gone) { found[c.id] = { type: 'gone' }; next.push(c); continue; }
        if (s.price !== c.price) found[c.id] = { type: 'price', from: c.price };
        else if (!s.available) found[c.id] = { type: 'oos' };
        next.push({ ...c, slug: s.slug, name: s.name, price: s.price, unit: s.unit, minQty: s.minQty, packSize: s.packSize, image: s.image, qty: c.qty ? fixQty(c.qty, s) : startQty(s) });
      }
      setCart(next);
      setIssues(found);
    } catch { /* offline: keep what we have */ }
  }, []);
  useEffect(() => { revalidate(); }, [revalidate]);

  const line = (p, q) => ({ id: p.id, slug: p.slug, name: p.name, price: p.price, unit: p.unit, minQty: p.minQty, packSize: p.packSize || 1, image: p.image, qty: q });
  const merge = (c, p, q) => {
    const i = c.findIndex((x) => x.id === p.id);
    if (i >= 0) return c.map((x, j) => (j === i ? { ...x, ...line(p, fixQty((Number(x.qty) || 0) + q, p)) } : x));
    return [...c, line(p, q)];
  };

  const add = (p, qty) => {
    const q = fixQty(qty ?? startQty(p), p);
    notify({ title: 'Added to cart', sub: `${p.name} · ${q} ${p.unit}`, image: p.image, to: '/cart', toLabel: 'View cart' });
    setCart((c) => merge(c, p, q));
  };
  const addMany = (items, label) => {
    setCart((c) => items.reduce((acc, { product, qty }) => merge(acc, product, fixQty(qty, product)), c));
    notify({ title: 'Kit added to cart', sub: `${label} · ${items.length} products`, to: '/cart', toLabel: 'View cart' });
  };
  const setQty = (id, qty) => setCart((c) => c.map((x) => (x.id === id ? { ...x, qty } : x)));
  const remove = (id) => {
    const idx = cartRef.current.findIndex((x) => x.id === id);
    const item = cartRef.current[idx];
    setCart((c) => c.filter((x) => x.id !== id));
    if (item) notify({ title: 'Removed from cart', sub: item.name, image: item.image, actionLabel: 'Undo', onAction: () => setCart((c) => (c.some((x) => x.id === id) ? c : [...c.slice(0, idx), item, ...c.slice(idx)])) }, 5000);
  };
  const clear = () => setCart([]);
  const total = cart.reduce((s, x) => s + x.price * (Number(x.qty) || 0), 0);
  const count = cart.length;
  const qtyTotal = cart.reduce((s, x) => s + (Number(x.qty) || 0), 0);
  const minOrder = Number(settings.minOrder) || 5000;

  return (
    <Ctx.Provider value={{ user, ready, login, logout, cart, add, addMany, setQty, remove, clear, total, count, qtyTotal, settings, minOrder, issues, revalidate, notify, setCart }}>
      {children}
      {toast && (
        <div key={toast.key} className={`toast${toast.show ? ' show' : ''}`} role="status" aria-live="polite">
          <div className="toast-thumb">{toast.image ? <img src={toast.image} alt="" /> : <span>✓</span>}</div>
          <div className="toast-body">
            <strong>{toast.title}</strong>
            <small>{toast.sub}</small>
          </div>
          {toast.to && <Link to={toast.to} className="toast-link" onClick={dismissToast}>{toast.toLabel}</Link>}
          {toast.onAction && <button className="toast-link" onClick={() => { toast.onAction(); dismissToast(); }}>{toast.actionLabel}</button>}
          <button className="toast-x" aria-label="Dismiss" onClick={dismissToast}>×</button>
          <i className="toast-bar" style={{ animationDuration: `${toast.ms}ms` }} />
        </div>
      )}
    </Ctx.Provider>
  );
}
