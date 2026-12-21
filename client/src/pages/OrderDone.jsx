import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, waLink, rupee } from '../api';
import { useStore } from '../store';
import { useMeta } from '../hooks';
import { OrderView } from '../components';

export default function OrderDone() {
  const { id } = useParams();
  const { state } = useLocation();
  const { settings, user } = useStore();
  const [order, setOrder] = useState(state?.order?.id === Number(id) ? state.order : null);
  const [err, setErr] = useState('');
  useMeta('Order placed');
  useEffect(() => {
    if (order || !user) return;
    api(`/orders/${id}`).then(setOrder).catch((e) => setErr(e.message));
  }, [id, order, user]);
  if (!order) return (
    <div className="container section"><h2>Order #{id}</h2>
      <p className="muted">{err || 'Enter your phone number on the tracking page to view this order.'}</p>
      <Link className="btn primary" to={`/track?id=${id}`}>Track this order</Link></div>
  );
  const msg = `Hello Radhe EV, I placed order #${order.id} (${rupee(order.total)}):\n${order.items.map((i) => `• ${i.name} × ${i.qty}`).join('\n')}\nPlease confirm stock and rate.`;
  return (
    <div className="container section done">
      <div className="card pad success no-print">
        <div className="tick">✓</div>
        <h2>Thank you, order #{order.id} placed!</h2>
        <p className="muted">Our team will confirm stock and the final rate on WhatsApp / phone ({order.phone}) and send you an invoice with packing &amp; freight.</p>
        <div className="row center">
          <a className="btn primary lg" href={waLink(settings, msg)} target="_blank" rel="noreferrer">💬 Confirm on WhatsApp</a>
          <Link className="btn ghost lg" to={`/track?id=${order.id}&phone=${encodeURIComponent(order.phone)}`}>Track order</Link>
        </div>
        <ol className="next">
          <li>We check stock and finalise the rate</li><li>You receive the invoice (items + packing &amp; freight)</li><li>You pay, and we dispatch or keep it ready for pickup</li>
        </ol>
      </div>
      <OrderView order={order} onChange={setOrder} />
      <p className="center no-print"><Link to="/shop" className="link">← Continue shopping</Link></p>
    </div>
  );
}
