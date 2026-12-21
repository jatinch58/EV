import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('cart') || '[]'));
  const [ready, setReady] = useState(false);

  useEffect(() => { localStorage.setItem('cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    if (!localStorage.getItem('token')) return setReady(true);
    api('/auth/me').then(setUser).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);

  const login = (token, u) => { localStorage.setItem('token', token); setUser(u); };
  const logout = () => { localStorage.removeItem('token'); setUser(null); };

  const add = (p, qty) => setCart((c) => {
    const q = qty ?? p.minQty;
    const i = c.findIndex((x) => x.id === p.id);
    if (i >= 0) return c.map((x, j) => (j === i ? { ...x, qty: (Number(x.qty) || 0) + q } : x));
    return [...c, { id: p.id, name: p.name, price: p.price, unit: p.unit, minQty: p.minQty, image: p.image, qty: q }];
  });
  const setQty = (id, qty) => setCart((c) => c.map((x) => (x.id === id ? { ...x, qty } : x)));
  const remove = (id) => setCart((c) => c.filter((x) => x.id !== id));
  const clear = () => setCart([]);
  const total = cart.reduce((s, x) => s + x.price * (Number(x.qty) || 0), 0);
  const count = cart.length;

  return <Ctx.Provider value={{ user, ready, login, logout, cart, add, setQty, remove, clear, total, count }}>{children}</Ctx.Provider>;
}
