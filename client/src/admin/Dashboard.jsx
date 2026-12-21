import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, rupee } from '../api';

function RevenueChart({ series }) {
  const [hi, setHi] = useState(null);
  const max = Math.max(...series.map((d) => d.total), 1);
  const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const cur = hi != null ? series[hi] : null;
  return (
    <div className="card pad chart">
      <div className="between"><h3>Revenue, last 14 days</h3>
        <span className="chart-readout" aria-live="polite">{cur ? <><b>{rupee(cur.total)}</b> · {cur.orders} orders · {day(cur.date)}</> : <span className="muted">Hover or tap a bar</span>}</span></div>
      <div className="bars" role="img" aria-label={`Daily revenue for the last 14 days, highest ${rupee(max)}`} onMouseLeave={() => setHi(null)}>
        {series.map((d, i) => (
          <button key={d.date} className={`cbar${hi === i ? ' on' : ''}`} onMouseEnter={() => setHi(i)} onFocus={() => setHi(i)} onClick={() => setHi(i)} aria-label={`${day(d.date)}: ${rupee(d.total)}, ${d.orders} orders`}>
            <i style={{ height: `${Math.max(d.total ? 4 : 1, (d.total / max) * 100)}%` }} />
            <small>{i % 2 === 0 || i === series.length - 1 ? new Date(d.date).getDate() : ''}</small>
          </button>
        ))}
      </div>
      <table className="sr-only"><caption>Daily revenue</caption><tbody>{series.map((d) => <tr key={d.date}><th>{day(d.date)}</th><td>{rupee(d.total)}</td><td>{d.orders} orders</td></tr>)}</tbody></table>
    </div>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/admin/stats').then(setS).catch(() => setS(false)); }, []);
  if (s === false) return <p className="warn">Could not load stats.</p>;
  if (!s) return <p className="muted">Loading…</p>;
  const tiles = [['Revenue', rupee(s.revenue)], ['Orders', s.orders], ['Pending orders', s.pending, '/admin/orders'], ['Orders today', s.ordersToday], ['Products', s.products], ['Out of stock', s.outOfStock, '/admin/products'], ['Customers', s.users]];
  return (
    <>
      <h2>Dashboard</h2>
      <div className="stats">{tiles.map(([k, v, to]) => {
        const T = to ? Link : 'div';
        return <T to={to} className={`card stat${k === 'Pending orders' && v > 0 ? ' alert' : ''}`} key={k}><small className="muted">{k}</small><b>{v}</b></T>;
      })}</div>
      <RevenueChart series={s.series} />
      <div className="dash-grid">
        <div className="card pad"><h3>Low stock</h3>
          {s.lowStock.length === 0 ? <p className="muted">Nothing running low 🎉</p> : s.lowStock.map((p) => <div className="sum" key={p.id}><span>{p.name}</span><b className="warn">{p.stock} {p.unit}</b></div>)}
        </div>
        <div className="card pad"><h3>Top products</h3>
          {s.topProducts.length === 0 ? <p className="muted">No sales yet</p> : s.topProducts.map((p) => <div className="sum" key={p.productId}><span>{p.name}</span><b>{p.qty} sold</b></div>)}
        </div>
        <div className="card pad"><h3>Top customers</h3>
          {s.topCustomers.length === 0 ? <p className="muted">No orders yet</p> : s.topCustomers.map((c) => <div className="sum" key={c.phone + c.name}><span>{c.name}<br /><small className="muted">{c.orders} orders</small></span><b>{rupee(c.total)}</b></div>)}
        </div>
      </div>
    </>
  );
}
