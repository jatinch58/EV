import { useEffect, useState } from 'react';
import { api, rupee } from '../api';
import { useStore } from '../store';
import { Pager, qstr } from './Pager';

export default function Users() {
  const { user: me, notify } = useStore();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('CUSTOMER');
  const [page, setPage] = useState(1);
  const [d, setD] = useState({ items: [], pages: 1, total: 0 });
  const load = () => api(`/admin/users?${qstr({ q, role, page })}`).then(setD);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [q, role, page]); // eslint-disable-line
  const patch = async (u, body) => {
    try { await api(`/admin/users/${u.id}`, { method: 'PATCH', body }); load(); } catch (e) { notify({ title: 'Could not update', sub: e.message }, 4000); }
  };
  return (
    <>
      <h2>Customers <small className="muted">({d.total})</small></h2>
      <div className="filterbar">
        <input type="search" placeholder="Search name, email, phone…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="CUSTOMER">Customers</option><option value="ADMIN">Admins</option><option value="">All</option></select>
      </div>
      <div className="card tablewrap">
        <table className="rt">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Joined</th><th /></tr></thead>
          <tbody>{d.items.map((u) => (
            <tr key={u.id} className={u.active ? '' : 'dim'}>
              <td data-l="Name">{u.name}{u.role === 'ADMIN' && <span className="tag">Admin</span>}{!u.active && <span className="tag red">Blocked</span>}</td>
              <td data-l="Email">{u.email}</td><td data-l="Phone">{u.phone || '—'}</td><td data-l="Orders">{u.orders}</td><td data-l="Spent">{rupee(u.spent)}</td>
              <td data-l="Joined">{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
              <td className="right acts">{u.id !== me.id && <>
                <button className="link" onClick={() => patch(u, { role: u.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN' })}>{u.role === 'ADMIN' ? 'Remove admin' : 'Make admin'}</button>
                <button className={`link ${u.active ? 'danger' : ''}`} onClick={() => patch(u, { active: !u.active })}>{u.active ? 'Block' : 'Unblock'}</button></>}</td>
            </tr>))}
            {!d.items.length && <tr><td colSpan="7" className="muted">No customers found.</td></tr>}</tbody>
        </table>
      </div>
      <Pager page={d.page || 1} pages={d.pages} onPage={setPage} />
    </>
  );
}
