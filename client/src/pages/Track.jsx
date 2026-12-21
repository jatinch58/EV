import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useMeta } from '../hooks';
import { OrderView } from '../components';

export default function Track() {
  const [sp] = useSearchParams();
  const [f, setF] = useState({ id: sp.get('id') || '', phone: sp.get('phone') || localStorage.getItem('trackPhone') || '' });
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useMeta('Track your order', 'Track your Radhe EV wholesale order with your order number and phone.');
  const look = async (e) => {
    e?.preventDefault(); setErr(''); setBusy(true);
    try {
      setOrder(await api('/orders/track', { method: 'POST', body: { id: Number(f.id), phone: f.phone } }));
      try { localStorage.setItem('trackPhone', f.phone); } catch { /* ignore */ }
    } catch (e) { setOrder(null); setErr(e.message); } finally { setBusy(false); }
  };
  useEffect(() => { if (f.id && f.phone && sp.get('phone')) look(); }, []); // eslint-disable-line
  return (
    <div className="container section narrow">
      <h2>Track your order</h2>
      <form className="card form" onSubmit={look}>
        <input placeholder="Order number (e.g. 105)" inputMode="numeric" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value.replace(/\D/g, '') })} required />
        <input placeholder="Phone used while ordering" type="tel" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required minLength={10} />
        {err && <p className="warn" role="alert">{err}</p>}
        <button className="btn primary block lg" disabled={busy}>{busy ? 'Checking…' : 'Track order'}</button>
      </form>
      {order && <OrderView order={order} onChange={setOrder} />}
    </div>
  );
}
