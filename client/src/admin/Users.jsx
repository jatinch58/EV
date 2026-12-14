import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Users() {
  const [list, setList] = useState([]);
  useEffect(() => { api('/admin/users').then(setList); }, []);
  return (
    <>
      <h2>Customers</h2>
      <div className="card tablewrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th></tr></thead>
        <tbody>{list.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.phone || '—'}</td><td>{u.role}</td><td>{new Date(u.createdAt).toLocaleDateString()}</td></tr>)}</tbody>
      </table></div>
    </>
  );
}
