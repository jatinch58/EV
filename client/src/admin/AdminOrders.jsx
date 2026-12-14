import { useEffect, useState } from 'react';
import { api, rupee } from '../api';

const STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const load = () => api('/admin/orders').then(setOrders);
  useEffect(() => { load(); }, []);
  const setStatus = async (id, status) => { await api(`/admin/orders/${id}`, { method: 'PATCH', body: { status } }); load(); };
  return (
    <>
      <h2>Orders</h2>
      {orders.length === 0 && <p className="muted">No orders yet.</p>}
      {orders.map((o) => (
        <div className="card order" key={o.id}>
          <div className="between"><b>#{o.id} · {o.user.name}</b>
            <select value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <small className="muted">{o.name} · {o.phone} · {o.address}, {o.city} {o.pincode}</small>
          {o.items.map((i) => <div className="sum" key={i.id}><span>{i.name} × {i.qty}</span><span>{rupee(i.price * i.qty)}</span></div>)}
          <div className="sum"><b>Total</b><b>{rupee(o.total)}</b></div>
        </div>
      ))}
    </>
  );
}
