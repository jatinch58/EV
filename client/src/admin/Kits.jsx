import { useEffect, useState } from 'react';
import { api, rupee } from '../api';

const blank = { name: '', description: '', tone: 'a', active: true, position: 0, items: [{ productId: '', qty: 10 }] };

export default function Kits() {
  const [kits, setKits] = useState([]);
  const [prods, setProds] = useState([]);
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api('/admin/kits').then(setKits);
  useEffect(() => { load(); api('/admin/products?limit=1000&sort=name').then((d) => setProds(d.items)); }, []);
  const open = (k) => { setErr(''); setF(k ? { ...k, description: k.description || '', items: k.items.map(({ productId, qty }) => ({ productId, qty })) } : { ...blank }); };
  const setItem = (i, patch) => setF({ ...f, items: f.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    const items = f.items.filter((i) => i.productId && Number(i.qty) > 0).map((i) => ({ productId: Number(i.productId), qty: Number(i.qty) }));
    try {
      const body = { name: f.name, description: f.description || null, tone: f.tone, active: f.active, position: Number(f.position) || 0, items };
      await api(f.id ? `/admin/kits/${f.id}` : '/admin/kits', { method: f.id ? 'PUT' : 'POST', body });
      setF(null); load();
    } catch (er) { setErr(er.message); }
  };
  const del = async (k) => { if (confirm(`Delete "${k.name}"?`)) { await api(`/admin/kits/${k.id}`, { method: 'DELETE' }); load(); } };
  const price = (id) => prods.find((p) => p.id === Number(id))?.price || 0;
  const sum = f ? f.items.reduce((s, i) => s + price(i.productId) * (Number(i.qty) || 0), 0) : 0;
  return (
    <>
      <div className="between"><h2>Startup kits</h2><button className="btn primary" onClick={() => open()}>+ Add kit</button></div>
      <p className="muted">Bundles shown on the homepage. Customers add the whole kit to the cart in one tap. The kit price is the sum of live product prices.</p>
      {f && (
        <form className="card form" onSubmit={save}>
          <input placeholder="Kit name (e.g. Basic Startup Kit)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} />
          <input placeholder="Short description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div className="three">
            <label className="field"><span>Colour</span><select value={f.tone} onChange={(e) => setF({ ...f, tone: e.target.value })}><option value="a">Orange</option><option value="b">Blue</option><option value="c">Green</option></select></label>
            <label className="field"><span>Order</span><input type="number" value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} /></label>
            <label className="check"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Visible</label>
          </div>
          <h4 className="sub">Products in this kit</h4>
          {f.items.map((it, i) => (
            <div className="kititem" key={i}>
              <select value={it.productId} onChange={(e) => setItem(i, { productId: e.target.value })} required aria-label="Product"><option value="">Select product…</option>{prods.map((p) => <option key={p.id} value={p.id}>{p.name} ({rupee(p.price)})</option>)}</select>
              <input type="number" inputMode="numeric" min="1" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} aria-label="Quantity" />
              <button type="button" className="icon-btn" onClick={() => setF({ ...f, items: f.items.filter((_, j) => j !== i) })} aria-label="Remove">✕</button>
            </div>
          ))}
          <button type="button" className="btn ghost" onClick={() => setF({ ...f, items: [...f.items, { productId: '', qty: 10 }] })}>+ Add product</button>
          <p><b>Kit total: {rupee(sum)}</b></p>
          {err && <p className="warn">{err}</p>}
          <div className="row"><button className="btn primary">Save kit</button><button type="button" className="btn ghost" onClick={() => setF(null)}>Cancel</button></div>
        </form>
      )}
      {kits.map((k) => (
        <div className={`card order${k.active ? '' : ' dim'}`} key={k.id}>
          <div className="between"><b>{k.name} {!k.active && <span className="tag">Hidden</span>}</b><b>{rupee(k.total)}</b></div>
          <small className="muted">{k.items.length} products · {k.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</small>
          <div className="row"><button className="link" onClick={() => open(k)}>Edit</button><button className="link danger" onClick={() => del(k)}>Delete</button></div>
        </div>
      ))}
      {!kits.length && !f && <p className="muted">No kits yet.</p>}
    </>
  );
}
