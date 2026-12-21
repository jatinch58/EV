import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';
import { OrderView } from '../components';

// Standalone, print-only page opened from Admin → Orders → Print.
export default function Invoice() {
  const { id } = useParams();
  const { user } = useStore();
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api(`/orders/${id}`).then(setOrder).catch((e) => setErr(e.message)); }, [id]);
  useEffect(() => { if (order) setTimeout(() => window.print(), 400); }, [order]);
  if (err) return <div className="container section"><p className="warn">{err}</p></div>;
  if (!order) return <div className="container section muted">Loading…{user ? '' : ''}</div>;
  return (
    <div className="container section narrow invoice">
      <button className="btn primary no-print" onClick={() => window.print()}>Print / Save as PDF</button>
      <OrderView order={order} hideActions />
    </div>
  );
}
