import { useRef, useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { api, rupee, STATES } from '../api';
import { useStore } from '../store';
import { useMeta } from '../hooks';

const SAVED = 'checkoutInfo';
const load = () => { try { return JSON.parse(localStorage.getItem(SAVED) || '{}'); } catch { return {}; } };

export default function Checkout() {
  const { cart, total, clear, user, minOrder, settings } = useStore();
  const saved = load();
  const [f, setF] = useState({
    name: user?.name || saved.name || '', phone: user?.phone || saved.phone || '', address: saved.address || '', city: saved.city || '',
    state: saved.state || '', pincode: saved.pincode || '', gstin: saved.gstin || '', delivery: 'TRANSPORT', note: '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const placed = useRef(false); // stops the empty-cart redirect firing after a successful order
  useMeta('Checkout');
  if (!placed.current && (!cart.length || total < minOrder)) return <Navigate to="/cart" />;
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const pickup = f.delivery === 'PICKUP';
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const body = {
        ...f, gstin: f.gstin.trim(),
        ...(pickup && { address: `Pickup from shop: ${settings.address}`, city: 'Delhi', state: 'Delhi', pincode: '110005' }),
        items: cart.map((c) => ({ productId: c.id, qty: Number(c.qty) })),
      };
      const order = await api('/orders', { method: 'POST', body });
      try { localStorage.setItem(SAVED, JSON.stringify({ name: f.name, phone: f.phone, address: f.address, city: f.city, state: f.state, pincode: f.pincode, gstin: f.gstin })); } catch { /* ignore */ }
      placed.current = true;
      nav(`/order/${order.id}`, { state: { order }, replace: true });
      clear();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <form className="container section cartpage" onSubmit={submit}>
      <div>
        {!user && <div className="card pad login-hint">Have an account? <Link to="/login" state={{ from: '/checkout' }}>Login</Link> to track orders easily. Or just continue as a guest.</div>}
        <div className="card form">
          <h2>Contact &amp; delivery</h2>
          <input placeholder="Full name" autoComplete="name" value={f.name} onChange={on('name')} required minLength={2} />
          <input placeholder="Mobile number" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={on('phone')} required minLength={10} pattern="[0-9+\-\s]{10,15}" />
          <div className="seg" role="radiogroup" aria-label="Delivery method">
            <label className={!pickup ? 'on' : ''}><input type="radio" name="delivery" checked={!pickup} onChange={() => setF({ ...f, delivery: 'TRANSPORT' })} /> 🚚 Transport / courier</label>
            <label className={pickup ? 'on' : ''}><input type="radio" name="delivery" checked={pickup} onChange={() => setF({ ...f, delivery: 'PICKUP' })} /> 🏬 Pickup from shop</label>
          </div>
          {pickup ? <p className="muted">Pickup from {settings.address}. {settings.hours}. We will confirm when your order is ready.</p> : <>
            <input placeholder="Address (shop / house no., street)" autoComplete="street-address" value={f.address} onChange={on('address')} required minLength={5} />
            <div className="two"><input placeholder="City" autoComplete="address-level2" value={f.city} onChange={on('city')} required />
              <input placeholder="Pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} pattern="[1-9][0-9]{5}" title="6-digit pincode" value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value.replace(/\D/g, '') })} required /></div>
            <select value={f.state} onChange={on('state')} required aria-label="State"><option value="">Select state</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
          </>}
          <input placeholder="GSTIN (optional, for GST invoice)" value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value.toUpperCase() })} maxLength={15} />
          <textarea placeholder="Note (optional): preferred transport, urgency…" value={f.note} onChange={on('note')} rows={3} />
        </div>
      </div>
      <aside className="card summary">
        <h3>Order summary</h3>
        {cart.map((c) => <div className="sum" key={c.id}><span>{c.name} × {c.qty}</span><span>{rupee(c.price * c.qty)}</span></div>)}
        <div className="sum total"><b>Items total</b><b>{rupee(total)}</b></div>
        <p className="muted small"><b>How payment works:</b> we confirm stock and final rate on WhatsApp, then send an invoice including packing &amp; freight. You pay against that invoice. No payment is taken now.</p>
        {err && <p className="warn" role="alert">{err}</p>}
        <button className="btn primary block lg" disabled={busy}>{busy ? 'Placing…' : 'Place order'}</button>
      </aside>
    </form>
  );
}
