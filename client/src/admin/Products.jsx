import { useEffect, useState } from 'react';
import { api, rupee } from '../api';

const blank = { name: '', price: '', unit: 'PCS', minQty: 1, stock: 0, image: '', tags: '', description: '', popular: false, active: true, categoryId: '' };

export default function Products() {
  const [list, setList] = useState([]);
  const [cats, setCats] = useState([]);
  const [f, setF] = useState(null); // form state, null = closed
  const [err, setErr] = useState('');
  const load = () => api('/admin/products').then(setList);
  useEffect(() => { load(); api('/categories').then(setCats); }, []);

  const save = async (e) => {
    e.preventDefault(); setErr('');
    const body = {
      name: f.name, description: f.description || null, image: f.image || null, unit: f.unit,
      price: Number(f.price), minQty: Number(f.minQty), stock: Number(f.stock), categoryId: Number(f.categoryId),
      tags: String(f.tags).split(',').map((t) => t.trim()).filter(Boolean), popular: !!f.popular, active: !!f.active,
    };
    try {
      await api(f.id ? `/admin/products/${f.id}` : '/admin/products', { method: f.id ? 'PUT' : 'POST', body });
      setF(null); load();
    } catch (e) { setErr(e.message); }
  };
  const del = async (p) => { if (confirm(`Hide "${p.name}" from the store?`)) { await api(`/admin/products/${p.id}`, { method: 'DELETE' }); load(); } };
  const on = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <>
      <div className="between"><h2>Products</h2><button className="btn primary" onClick={() => setF({ ...blank, categoryId: cats[0]?.id || '' })}>+ Add product</button></div>
      {f && (
        <form className="card form" onSubmit={save}>
          <input placeholder="Name" value={f.name} onChange={on('name')} required />
          <select value={f.categoryId} onChange={on('categoryId')} required>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <div className="two"><input type="number" placeholder="Price ₹" value={f.price} onChange={on('price')} required min="1" /><input placeholder="Unit" value={f.unit} onChange={on('unit')} /></div>
          <div className="two"><input type="number" placeholder="Min qty" value={f.minQty} onChange={on('minQty')} min="1" /><input type="number" placeholder="Stock" value={f.stock} onChange={on('stock')} min="0" /></div>
          <input placeholder="Image URL" value={f.image || ''} onChange={on('image')} />
          <input placeholder="Tags (comma separated)" value={f.tags} onChange={on('tags')} />
          <textarea placeholder="Description" value={f.description || ''} onChange={on('description')} />
          <label><input type="checkbox" checked={f.popular} onChange={on('popular')} /> Popular</label>
          <label><input type="checkbox" checked={f.active} onChange={on('active')} /> Visible in store</label>
          {err && <p className="warn">{err}</p>}
          <div className="row"><button className="btn primary">Save</button><button type="button" className="btn ghost" onClick={() => setF(null)}>Cancel</button></div>
        </form>
      )}
      <div className="card tablewrap">
        <table>
          <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td><td>{p.category.name}</td><td>{rupee(p.price)}</td><td>{p.stock}</td><td>{p.active ? 'Live' : 'Hidden'}</td>
              <td className="right"><button className="link" onClick={() => setF({ ...p, tags: p.tags.join(', ') })}>Edit</button> <button className="link danger" onClick={() => del(p)}>Hide</button></td>
            </tr>))}</tbody>
        </table>
      </div>
    </>
  );
}
