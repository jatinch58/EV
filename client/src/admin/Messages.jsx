import { useEffect, useState } from 'react';
import { api, fmtDate, waLink } from '../api';

export default function Messages() {
  const [type, setType] = useState('');
  const [list, setList] = useState(null);
  const load = () => api(`/admin/enquiries${type ? `?type=${type}` : ''}`).then(setList);
  useEffect(() => { load(); }, [type]); // eslint-disable-line
  const toggle = async (m) => { await api(`/admin/enquiries/${m.id}`, { method: 'PATCH', body: { resolved: !m.resolved } }); load(); };
  return (
    <>
      <div className="between"><h2>Messages &amp; complaints</h2>
        <select value={type} onChange={(e) => setType(e.target.value)}><option value="">All</option><option value="CONTACT">Contact</option><option value="COMPLAINT">Complaints</option></select></div>
      {!list ? <p className="muted">Loading…</p> : list.length === 0 ? <p className="muted">No messages yet.</p> : list.map((m) => (
        <div className={`card order${m.resolved ? ' dim' : ''}`} key={m.id}>
          <div className="between"><b>{m.name} <span className={`tag ${m.type === 'COMPLAINT' ? 'red' : ''}`}>{m.type === 'COMPLAINT' ? 'Complaint' : 'Contact'}</span>{m.orderId && <span className="tag">Order #{m.orderId}</span>}</b>
            <small className="muted">{fmtDate(m.createdAt)}</small></div>
          <p className="msg">{m.message}</p>
          <div className="row"><a className="btn ghost" href={`tel:${m.phone}`}>📞 {m.phone}</a>
            <a className="btn ghost" target="_blank" rel="noreferrer" href={waLink({ whatsapp: '91' + m.phone.replace(/\D/g, '').slice(-10) }, `Hello ${m.name}, this is Radhe EV regarding your message.`)}>💬 WhatsApp</a>
            <button className="btn ghost" onClick={() => toggle(m)}>{m.resolved ? 'Re-open' : '✓ Mark resolved'}</button></div>
        </div>
      ))}
    </>
  );
}
