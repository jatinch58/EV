import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useMeta } from '../hooks';
import { OrderView } from '../components';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  useMeta('My orders');
  useEffect(() => { api('/orders/mine').then(setOrders).catch(() => setOrders([])); }, []);
  if (!orders) return <div className="container section muted">Loading…</div>;
  const upd = (o) => setOrders((l) => l.map((x) => (x.id === o.id ? o : x)));
  return (
    <div className="container section narrow">
      <h2>My orders</h2>
      {orders.length === 0 && <div className="card pad empty"><p className="muted">No orders yet.</p><Link className="btn primary" to="/shop">Browse catalog</Link></div>}
      {orders.map((o) => <OrderView key={o.id} order={o} onChange={upd} />)}
      <p className="muted small">Ordered as a guest? <Link to="/track">Track it with your phone number</Link>.</p>
    </div>
  );
}
