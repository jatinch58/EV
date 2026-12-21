import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from './store';
import { api, rupee, startQty, waLink, fmtDate, STATUS_LABEL } from './api';

/* ---------- quantity stepper (respects minimum + pack size) ---------- */
export function Qty({ value, min = 1, step = 1, onChange, compact }) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => setTxt(String(value)), [value]);
  const first = Math.ceil(min / step) * step;
  const commit = (n) => { const v = Math.max(first, Math.ceil((Number(n) || 0) / step) * step); setTxt(String(v)); onChange(v); };
  return (
    <div className={`stepper${compact ? ' sm' : ''}`}>
      <button type="button" aria-label="Decrease quantity" disabled={value <= first} onClick={() => commit(value - step)}>−</button>
      <input inputMode="numeric" aria-label="Quantity" value={txt} onChange={(e) => setTxt(e.target.value.replace(/\D/g, ''))}
        onBlur={() => commit(txt)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <button type="button" aria-label="Increase quantity" onClick={() => commit(value + step)}>+</button>
    </div>
  );
}

export function StockBadge({ p }) {
  if (!p.inStock) return <span className="stock out">Out of stock</span>;
  if (p.lowStock) return <span className="stock low">Few left</span>;
  return <span className="stock in">In stock</span>;
}

export function Thumb({ src, name, className = 'thumb' }) {
  return <div className={className}>{src ? <img src={src} alt={name} loading="lazy" /> : <span>{name?.[0]}</span>}</div>;
}

export function ProductCard({ p }) {
  const { add } = useStore();
  const [qty, setQty] = useState(startQty(p));
  return (
    <div className="card product">
      <Link to={`/product/${p.slug}`} aria-label={p.name}><Thumb src={p.image} name={p.name} /></Link>
      <div className="pbody">
        <small className="muted">{p.category?.name}</small>
        <Link to={`/product/${p.slug}`} className="pname">{p.name}</Link>
        <div className="price">{rupee(p.price)} <small>/ {p.unit}</small></div>
        <small className="muted">Min. {p.minQty} {p.unit}{p.packSize > 1 && ` · packs of ${p.packSize}`}</small>
        <StockBadge p={p} />
        {p.inStock && <Qty compact value={qty} min={p.minQty} step={p.packSize} onChange={setQty} />}
        <button className="btn primary block" disabled={!p.inStock} onClick={() => add(p, qty)}>{p.inStock ? 'Add to Cart' : 'Out of stock'}</button>
      </div>
    </div>
  );
}

export const SkeletonGrid = ({ n = 8 }) => (
  <div className="grid">{Array.from({ length: n }, (_, i) => <div className="card product skel" key={i}><div className="thumb" /><div className="pbody"><i /><i /><i className="s" /></div></div>)}</div>
);

export function Breadcrumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((c, i) => (i < items.length - 1 ? <span key={i}><Link to={c.to}>{c.label}</Link> / </span> : <span key={i} aria-current="page">{c.label}</span>))}
    </nav>
  );
}

/* ---------- floating WhatsApp + call buttons ---------- */
export function FloatingContact() {
  const { settings: s } = useStore();
  return (
    <div className="float-contact no-print">
      <a className="fab call" href={`tel:+91${s.phone1}`} aria-label="Call us">📞</a>
      <a className="fab wa" href={waLink(s, 'Hello Radhe EV, I want to enquire about spare parts.')} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
        💬
      </a>
    </div>
  );
}

/* ---------- order view (customer, track page, confirmation) ---------- */
const FLOW = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED'];

export function Timeline({ order }) {
  const at = (s) => (Array.isArray(order.history) ? [...order.history].reverse().find((h) => h.status === s)?.at : null);
  if (order.status === 'CANCELLED') return <p className="timeline-cancel">✕ Cancelled{at('CANCELLED') && <> · {fmtDate(at('CANCELLED'))}</>}</p>;
  const cur = FLOW.indexOf(order.status);
  return (
    <ol className="timeline">
      {FLOW.map((s, i) => (
        <li key={s} className={i < cur ? 'done' : i === cur ? 'now' : ''}>
          <b>{i <= cur ? '✓' : i + 1}</b><span>{STATUS_LABEL[s]}</span>{at(s) && <small>{fmtDate(at(s))}</small>}
        </li>
      ))}
    </ol>
  );
}

export function OrderView({ order, onChange, hideActions }) {
  const { settings, addMany, notify } = useStore();
  const [busy, setBusy] = useState(false);
  const reorder = async () => {
    setBusy(true);
    try {
      const res = await api('/cart/validate', { method: 'POST', body: { items: order.items.map((i) => ({ id: i.productId, qty: i.qty })) } });
      const items = res.filter((r) => !r.gone && r.available).map((r) => ({ product: r, qty: order.items.find((i) => i.productId === r.id).qty }));
      if (!items.length) return notify({ title: 'Items unavailable', sub: 'None of these products can be reordered right now.' });
      addMany(items, `Order #${order.id}`);
      if (items.length < order.items.length) notify({ title: 'Some items skipped', sub: `${order.items.length - items.length} item(s) are no longer available.` }, 5000);
    } finally { setBusy(false); }
  };
  const cancel = async () => {
    if (!confirm(`Cancel order #${order.id}?`)) return;
    setBusy(true);
    try { onChange?.(await api(`/orders/${order.id}/cancel`, { method: 'POST', body: { phone: order.phone } })); }
    catch (e) { notify({ title: 'Could not cancel', sub: e.message }, 5000); }
    finally { setBusy(false); }
  };
  const msg = `Hello Radhe EV, regarding my order #${order.id} (${rupee(order.total)}).`;
  return (
    <div className="card order orderview">
      <div className="print-only brand-print"><h2>RADHE EV – Wholesale EV Scooty Spare Parts</h2><p>{settings.address} · {settings.phone1}{settings.phone2 && `, ${settings.phone2}`}</p></div>
      <div className="between"><b>Order #{order.id}</b><span className={`badge ${order.status}`}>{STATUS_LABEL[order.status]}</span></div>
      <small className="muted">{fmtDate(order.createdAt)}</small>
      <Timeline order={order} />
      {(order.trackingNo || order.transporter) && (
        <p className="track-box">🚚 {order.transporter && <b>{order.transporter}</b>}{order.trackingNo && <> · Tracking / LR no: <b>{order.trackingNo}</b></>}</p>
      )}
      <div className="lines">
        {order.items.map((i) => <div className="sum" key={i.id}><span>{i.name} × {i.qty}</span><span>{rupee(i.price * i.qty)}</span></div>)}
        <div className="sum total"><b>Total (before packing &amp; freight)</b><b>{rupee(order.total)}</b></div>
      </div>
      <small className="muted addr">
        {order.delivery === 'PICKUP' ? 'Pickup from shop' : `${order.name}, ${order.address}, ${order.city}, ${order.state} ${order.pincode}`} · {order.phone}{order.gstin && ` · GSTIN ${order.gstin}`}
      </small>
      {!hideActions && (
        <div className="row no-print order-actions">
          <button className="btn ghost" onClick={reorder} disabled={busy}>↻ Reorder</button>
          <button className="btn ghost" onClick={() => window.print()}>🖨 Print</button>
          <a className="btn ghost" href={waLink(settings, msg)} target="_blank" rel="noreferrer">WhatsApp us</a>
          {order.status === 'PENDING' && <button className="btn ghost danger" onClick={cancel} disabled={busy}>Cancel order</button>}
        </div>
      )}
    </div>
  );
}
