import { useEffect, useState } from 'react';
import { api, rupee } from '../api';

export default function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/admin/stats').then(setS).catch(() => {}); }, []);
  if (!s) return <p className="muted">Loading…</p>;
  const tiles = [['Revenue', rupee(s.revenue)], ['Orders', s.orders], ['Products', s.products], ['Customers', s.users]];
  return <div className="stats">{tiles.map(([k, v]) => <div className="card stat" key={k}><small className="muted">{k}</small><b>{v}</b></div>)}</div>;
}
