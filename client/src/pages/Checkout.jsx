import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { api, rupee } from '../api';
import { useStore } from '../store';

export default function Checkout() {
  const { cart, total, clear, user } = useStore();
  const [f, setF] = useState({ name: user?.name || '', phone: user?.phone || '', address: '', city: '', pincode: '', note: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  if (!cart.length) return <Navigate to="/cart" />;
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api('/orders', { method: 'POST', body: { ...f, items: cart.map((c) => ({ productId: c.id, qty: c.qty })) } });
      clear(); nav('/orders');
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <form className="container section cartpage" onSubmit={submit}>
      <div className="card form">
        <h2>Delivery details</h2>
        <input placeholder="Full name" autoComplete="name" value={f.name} onChange={on('name')} required />
        <input type="tel" inputMode="tel" autoComplete="tel" placeholder="Phone" value={f.phone} onChange={on('phone')} required minLength={10} />
        <input autoComplete="street-address" placeholder="Address" value={f.address} onChange={on('address')} required />
        <div className="two"><input autoComplete="address-level2" placeholder="City" value={f.city} onChange={on('city')} required /><input inputMode="numeric" autoComplete="postal-code" placeholder="Pincode" value={f.pincode} onChange={on('pincode')} required minLength={6} /></div>
        <textarea placeholder="Note (optional)" value={f.note} onChange={on('note')} />
      </div>
      <aside className="card summary">
        <h3>Order</h3>
        {cart.map((c) => <div className="sum" key={c.id}><span>{c.name} × {c.qty}</span><span>{rupee(c.price * c.qty)}</span></div>)}
        <div className="sum"><b>Total</b><b>{rupee(total)}</b></div>
        <p className="muted">Payment: confirmed by our team after you place the order (online payment gateway can be added next).</p>
        {err && <p className="warn">{err}</p>}
        <button className="btn primary block lg" disabled={busy}>{busy ? 'Placing…' : 'Place order'}</button>
      </aside>
    </form>
  );
}
