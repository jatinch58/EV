import { useEffect, useState } from 'react';
import { api, rupee } from '../api';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api('/orders/mine').then(setOrders).catch(() => setOrders([])); }, []);
  if (!orders) return <div className="container section muted">Loading…</div>;
  return (
    <div className="container section">
      <h2>My orders</h2>
      {orders.length === 0 && <p className="muted">No orders yet.</p>}
      {orders.map((o) => (
        <div className="card order" key={o.id}>
          <div className="between"><b>Order #{o.id}</b><span className={`badge ${o.status}`}>{o.status}</span></div>
          <small className="muted">{new Date(o.createdAt).toLocaleString()}</small>
          {o.items.map((i) => <div className="sum" key={i.id}><span>{i.name} × {i.qty}</span><span>{rupee(i.price * i.qty)}</span></div>)}
          <div className="sum"><b>Total</b><b>{rupee(o.total)}</b></div>
        </div>
      ))}
    </div>
  );
}
