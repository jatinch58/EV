import { useEffect, useState } from 'react';
import { api } from '../api';
import { ImageField } from './ImageField';

export default function Categories() {
  const [list, setList] = useState([]);
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api('/admin/categories').then(setList);
  useEffect(() => { load(); }, []);
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      await api(f.id ? `/admin/categories/${f.id}` : '/admin/categories', { method: f.id ? 'PUT' : 'POST', body: { name: f.name, image: f.image || '' } });
      setF(null); load();
    } catch (er) { setErr(er.message); }
  };
  const del = async (c) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    try { await api(`/admin/categories/${c.id}`, { method: 'DELETE' }); load(); } catch (er) { alert(er.message); }
  };
  return (
    <>
      <div className="between"><h2>Categories</h2><button className="btn primary" onClick={() => { setF({ name: '', image: '' }); setErr(''); }}>+ Add category</button></div>
      {f && (
        <form className="card form" onSubmit={save}>
          <input placeholder="Category name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} />
          <ImageField label="Tile image" value={f.image} onChange={(image) => setF({ ...f, image })} />
          {err && <p className="warn">{err}</p>}
          <div className="row"><button className="btn primary">Save</button><button type="button" className="btn ghost" onClick={() => setF(null)}>Cancel</button></div>
        </form>
      )}
      <div className="card tablewrap">
        <table className="rt">
          <thead><tr><th>Image</th><th>Name</th><th>Products</th><th /></tr></thead>
          <tbody>{list.map((c) => (
            <tr key={c.id}>
              <td data-l="Image"><div className="mini">{c.image ? <img src={c.image} alt="" /> : c.name[0]}</div></td>
              <td data-l="Name">{c.name}</td><td data-l="Products">{c.products}</td>
              <td className="right acts"><button className="link" onClick={() => { setF({ ...c, image: c.image || '' }); setErr(''); }}>Edit</button> <button className="link danger" onClick={() => del(c)}>Delete</button></td>
            </tr>))}</tbody>
        </table>
      </div>
    </>
  );
}
