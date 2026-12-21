import { useEffect, useState } from 'react';
import { api, rupee, fmtDate, waLink, STATUS_LABEL } from '../api';
import { useStore } from '../store';
import { Pager, qstr } from './Pager';

const STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

function OrderRow({ o, onSaved }) {
  const { notify } = useStore();
  const [open, setOpen] = useState(false);
  const [x, setX] = useState({ transporter: o.transporter || '', trackingNo: o.trackingNo || '', adminNote: o.adminNote || '' });
  const [busy, setBusy] = useState(false);
  const patch = async (body, label) => {
    setBusy(true);
    try { const u = await api(`/admin/orders/${o.id}`, { method: 'PATCH', body }); onSaved({ ...o, ...u }); notify({ title: label, sub: `Order #${o.id}` }, 2200); }
    catch (er) { notify({ title: 'Could not update', sub: er.message }, 5000); } finally { setBusy(false); }
  };
  const setStatus = (s) => {
    if (s === 'CANCELLED' && !confirm(`Cancel order #${o.id}? Stock will be returned.`)) return;
    patch({ status: s }, `Marked ${STATUS_LABEL[s]}`);
  };
  const who = o.user?.name && o.user.name !== o.name ? `${o.name} (${o.user.name})` : o.name;
  const msg = `Hello ${o.name}, this is Radhe EV about your order #${o.id} (${rupee(o.total)}).` +
    ({ CONFIRMED: ' Your order is confirmed.', SHIPPED: ` Your order is dispatched${x.transporter ? ` via ${x.transporter}` : ''}${x.trackingNo ? `, LR/tracking no: ${x.trackingNo}` : ''}.`, DELIVERED: ' Your order is marked delivered. Thank you!' }[o.status] || ' Please confirm your order details.');
  return (
    <div className={`card order${o.status === 'CANCELLED' ? ' dim' : ''}`}>
      <div className="order-head" onClick={() => setOpen(!open)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(!open)} aria-expanded={open}>
        <div className="grow"><b>#{o.id} · {who}</b>{!o.userId && <span className="tag">Guest</span>}{o.delivery === 'PICKUP' && <span className="tag">Pickup</span>}<br /><small className="muted">{fmtDate(o.createdAt)} · {o.city} · {o.items.length} {o.items.length === 1 ? 'item' : 'items'}</small></div>
        <b>{rupee(o.total)}</b><span className={`badge ${o.status}`}>{STATUS_LABEL[o.status]}</span><span className="chev">{open ? '▴' : '▾'}</span>
      </div>
      {open && (
        <div className="order-body">
          <div className="row between"><label className="field inline"><span>Status</span>
            <select value={o.status} disabled={busy || o.status === 'CANCELLED'} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></label>
            <div className="row"><a className="btn ghost" target="_blank" rel="noreferrer" href={waLink({ whatsapp: '91' + o.phone.replace(/\D/g, '').slice(-10) }, msg)}>💬 WhatsApp</a>
              <a className="btn ghost" href={`tel:${o.phone}`}>📞 Call</a>
              <button className="btn ghost" onClick={() => window.open(`/invoice/${o.id}`, '_blank')}>🖨 Invoice</button></div></div>
          <p className="muted addr">{o.name} · {o.phone}<br />{o.delivery === 'PICKUP' ? 'Pickup from shop' : `${o.address}, ${o.city}, ${o.state} ${o.pincode}`}{o.gstin && <><br />GSTIN: <b>{o.gstin}</b></>}{o.note && <><br />Customer note: “{o.note}”</>}</p>
          <div className="lines">{o.items.map((i) => <div className="sum" key={i.id}><span>{i.name} × {i.qty}</span><span>{rupee(i.price * i.qty)}</span></div>)}<div className="sum total"><b>Total</b><b>{rupee(o.total)}</b></div></div>
          <div className="two"><input placeholder="Transporter / courier" value={x.transporter} onChange={(e) => setX({ ...x, transporter: e.target.value })} /><input placeholder="LR / tracking number" value={x.trackingNo} onChange={(e) => setX({ ...x, trackingNo: e.target.value })} /></div>
          <textarea placeholder="Internal note (customer cannot see)" rows={2} value={x.adminNote} onChange={(e) => setX({ ...x, adminNote: e.target.value })} />
          <button className="btn primary" disabled={busy} onClick={() => patch({ transporter: x.transporter || null, trackingNo: x.trackingNo || null, adminNote: x.adminNote || null }, 'Details saved')}>Save details</button>
        </div>
      )}
    </div>
  );
}

export default function AdminOrders() {
  const [flt, setFlt] = useState({ q: '', status: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [d, setD] = useState(null);
  const load = () => api(`/admin/orders?${qstr({ ...flt, page, limit: 15 })}`).then(setD).catch(() => setD({ items: [], pages: 1, total: 0 }));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [flt, page]); // eslint-disable-line
  const set = (k, v) => { setFlt({ ...flt, [k]: v }); setPage(1); };
  return (
    <>
      <h2>Orders {d && <small className="muted">({d.total})</small>}</h2>
      <div className="filterbar">
        <input type="search" placeholder="Search #, name, phone, city…" value={flt.q} onChange={(e) => set('q', e.target.value)} />
        <select value={flt.status} onChange={(e) => set('status', e.target.value)} aria-label="Status"><option value="">All status</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
        <label className="field inline"><span>From</span><input type="date" value={flt.from} onChange={(e) => set('from', e.target.value)} /></label>
        <label className="field inline"><span>To</span><input type="date" value={flt.to} onChange={(e) => set('to', e.target.value)} /></label>
      </div>
      {!d ? <p className="muted">Loading…</p> : d.items.length === 0 ? <p className="muted">No orders found.</p> : d.items.map((o) => <OrderRow key={o.id} o={o} onSaved={(u) => setD({ ...d, items: d.items.map((y) => (y.id === u.id ? { ...y, ...u } : y)) })} />)}
      {d && <Pager page={d.page || 1} pages={d.pages} onPage={setPage} />}
    </>
  );
}
