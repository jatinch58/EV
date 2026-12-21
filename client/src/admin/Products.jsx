import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useStore } from '../store';
import { ImageField } from './ImageField';
import { Pager, qstr } from './Pager';
import { download, parseCSV, toCSV } from './csv';

const blank = { name: '', price: '', unit: 'PCS', minQty: 1, packSize: 1, stock: 0, image: '', images: [], tags: '', description: '', popular: false, active: true, categoryId: '' };
const COLS = ['name', 'category', 'price', 'unit', 'minQty', 'packSize', 'stock', 'popular', 'active', 'tags', 'description', 'image'];

export default function Products() {
  const { notify } = useStore();
  const [flt, setFlt] = useState({ q: '', category: '', status: '', sort: 'new' });
  const [page, setPage] = useState(1);
  const [d, setD] = useState({ items: [], pages: 1, total: 0 });
  const [cats, setCats] = useState([]);
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState(new Set());
  const [pct, setPct] = useState('');
  const [report, setReport] = useState(null);
  const fileRef = useRef();
  const top = useRef();

  const load = () => api(`/admin/products?${qstr({ ...flt, page, limit: 25 })}`).then(setD);
  useEffect(() => { api('/categories').then(setCats); }, []);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [flt, page]); // eslint-disable-line
  const setFilter = (k, v) => { setFlt({ ...flt, [k]: v }); setPage(1); setSel(new Set()); };

  const open = (p) => { setErr(''); setF(p ? { ...p, tags: p.tags.join(', '), image: p.image || '', images: p.images || [], description: p.description || '' } : { ...blank, categoryId: cats[0]?.id || '' }); setTimeout(() => top.current?.scrollIntoView({ behavior: 'smooth' }), 50); };
  const save = async (e) => {
    e.preventDefault(); setErr('');
    const body = {
      name: f.name, description: f.description || null, image: f.image || null, images: f.images.filter(Boolean), unit: f.unit || 'PCS',
      price: Number(f.price), minQty: Number(f.minQty) || 1, packSize: Number(f.packSize) || 1, stock: Number(f.stock) || 0, categoryId: Number(f.categoryId),
      tags: String(f.tags).split(',').map((t) => t.trim().toLowerCase()).filter(Boolean), popular: !!f.popular, active: !!f.active,
    };
    try {
      await api(f.id ? `/admin/products/${f.id}` : '/admin/products', { method: f.id ? 'PUT' : 'POST', body });
      setF(null); load(); notify({ title: 'Product saved', sub: body.name }, 2500);
    } catch (er) { setErr(er.message); }
  };
  const patch = async (p, body) => { try { await api(`/admin/products/${p.id}`, { method: 'PUT', body }); load(); } catch (er) { notify({ title: 'Could not update', sub: er.message }, 4000); load(); } };
  const on = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const num = (p, k, min) => (e) => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= min && v !== p[k]) patch(p, { [k]: Math.round(v) }); else e.target.value = p[k]; };

  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allOn = d.items.length > 0 && d.items.every((p) => sel.has(p.id));
  const bulk = async (body, label) => {
    try { await api('/admin/products/bulk', { method: 'POST', body: { ids: [...sel], ...body } }); notify({ title: label, sub: `${sel.size} products` }, 2500); setSel(new Set()); setPct(''); load(); }
    catch (er) { notify({ title: 'Bulk action failed', sub: er.message }, 4000); }
  };

  const exportCsv = async () => {
    const all = await api(`/admin/products?${qstr({ ...flt, limit: 1000 })}`);
    download('products.csv', toCSV(all.items.map((p) => ({ ...p, category: p.category.name, tags: p.tags.join(';'), image: p.image || '' })), COLS));
  };
  const importCsv = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const rows = parseCSV(await file.text());
      if (!rows.length) throw new Error('The file has no rows. Use the exported CSV as a template.');
      setReport({ busy: true });
      setReport(await api('/admin/products/import', { method: 'POST', body: { rows } }));
      load();
    } catch (er) { setReport({ errors: [er.message], created: 0, updated: 0 }); }
  };

  return (
    <>
      <div className="between" ref={top}><h2>Products <small className="muted">({d.total})</small></h2>
        <div className="row"><button className="btn ghost" onClick={exportCsv}>⬇ Export CSV</button>
          <button className="btn ghost" onClick={() => fileRef.current.click()}>⬆ Import CSV</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={importCsv} />
          <button className="btn primary" onClick={() => open()}>+ Add product</button></div></div>
      {report && (
        <div className="card pad report">
          {report.busy ? 'Importing…' : <><b>Import finished:</b> {report.created} added, {report.updated} updated{report.errors?.length > 0 && <>, {report.errors.length} problem(s):<ul>{report.errors.map((x, i) => <li key={i} className="warn">{x}</li>)}</ul></>}
            <button className="link" onClick={() => setReport(null)}>Dismiss</button></>}
        </div>
      )}
      {f && (
        <form className="card form" onSubmit={save}>
          <h3>{f.id ? 'Edit product' : 'New product'}</h3>
          <input placeholder="Name" value={f.name} onChange={on('name')} required minLength={2} />
          <select value={f.categoryId} onChange={on('categoryId')} required aria-label="Category">{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <div className="two"><input type="number" inputMode="numeric" placeholder="Price ₹ per unit" value={f.price} onChange={on('price')} required min="1" /><input placeholder="Unit (PCS / SET)" value={f.unit} onChange={on('unit')} /></div>
          <div className="three">
            <label className="field"><span>Min qty</span><input type="number" inputMode="numeric" value={f.minQty} onChange={on('minQty')} min="1" /></label>
            <label className="field"><span>Pack size</span><input type="number" inputMode="numeric" value={f.packSize} onChange={on('packSize')} min="1" /></label>
            <label className="field"><span>Stock</span><input type="number" inputMode="numeric" value={f.stock} onChange={on('stock')} min="0" /></label>
          </div>
          <ImageField label="Main image" value={f.image} onChange={(image) => setF({ ...f, image })} />
          <h4 className="sub">More images</h4>
          {f.images.map((src, i) => <ImageField key={i} label={`Image ${i + 2}`} value={src} onChange={(v) => setF({ ...f, images: f.images.map((x, j) => (j === i ? v : x)) })} />)}
          {f.images.length < 7 && <button type="button" className="btn ghost" onClick={() => setF({ ...f, images: [...f.images, ''] })}>+ Add another image</button>}
          <input placeholder="Search tags (comma separated)" value={f.tags} onChange={on('tags')} />
          <textarea placeholder="Description" rows={4} value={f.description} onChange={on('description')} />
          <label className="check"><input type="checkbox" checked={f.popular} onChange={on('popular')} /> Popular (shown on homepage)</label>
          <label className="check"><input type="checkbox" checked={f.active} onChange={on('active')} /> Visible in store</label>
          {err && <p className="warn">{err}</p>}
          <div className="row"><button className="btn primary">Save</button><button type="button" className="btn ghost" onClick={() => setF(null)}>Cancel</button></div>
        </form>
      )}
      <div className="filterbar">
        <input type="search" placeholder="Search products…" value={flt.q} onChange={(e) => setFilter('q', e.target.value)} />
        <select value={flt.category} onChange={(e) => setFilter('category', e.target.value)} aria-label="Category"><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={flt.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Status"><option value="">All status</option><option value="active">Live</option><option value="hidden">Hidden</option><option value="low">Low stock (≤20)</option><option value="out">Out of stock</option></select>
        <select value={flt.sort} onChange={(e) => setFilter('sort', e.target.value)} aria-label="Sort"><option value="new">Newest</option><option value="name">Name A–Z</option><option value="price_asc">Price ↑</option><option value="price_desc">Price ↓</option><option value="stock">Stock ↑</option></select>
      </div>
      {sel.size > 0 && (
        <div className="card bulkbar">
          <b>{sel.size} selected</b>
          <button className="btn ghost" onClick={() => bulk({ patch: { active: false } }, 'Hidden')}>Hide</button>
          <button className="btn ghost" onClick={() => bulk({ patch: { active: true } }, 'Made visible')}>Show</button>
          <button className="btn ghost" onClick={() => bulk({ patch: { popular: true } }, 'Marked popular')}>★ Popular</button>
          <button className="btn ghost" onClick={() => bulk({ patch: { popular: false } }, 'Unmarked popular')}>☆ Not popular</button>
          <span className="pctbox"><input type="number" inputMode="decimal" placeholder="±% price" value={pct} onChange={(e) => setPct(e.target.value)} /><button className="btn primary" disabled={!Number(pct)} onClick={() => confirm(`Change price of ${sel.size} products by ${pct}%?`) && bulk({ pricePercent: Number(pct) }, 'Prices updated')}>Apply</button></span>
          <button className="link" onClick={() => setSel(new Set())}>Clear</button>
        </div>
      )}
      <div className="card tablewrap">
        <table className="rt">
          <thead><tr><th><input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(d.items.map((p) => p.id)))} /></th><th>Product</th><th>Category</th><th>Price ₹</th><th>Stock</th><th>Status</th><th /></tr></thead>
          <tbody>{d.items.map((p) => (
            <tr key={p.id} className={p.active ? '' : 'dim'}>
              <td className="sel"><input type="checkbox" aria-label={`Select ${p.name}`} checked={sel.has(p.id)} onChange={() => toggle(p.id)} /></td>
              <td data-l="Product"><div className="prodcell"><div className="mini">{p.image ? <img src={p.image} alt="" loading="lazy" /> : p.name[0]}</div><span>{p.name}{p.popular && <span className="tag">★</span>}</span></div></td>
              <td data-l="Category">{p.category.name}</td>
              <td data-l="Price ₹"><input className="cell" type="number" inputMode="numeric" min="1" key={`p${p.price}`} defaultValue={p.price} onBlur={num(p, 'price', 1)} aria-label="Price" /></td>
              <td data-l="Stock"><input className={`cell${p.stock === 0 ? ' bad' : p.stock <= 20 ? ' low' : ''}`} type="number" inputMode="numeric" min="0" key={`s${p.stock}`} defaultValue={p.stock} onBlur={num(p, 'stock', 0)} aria-label="Stock" /></td>
              <td data-l="Status">{p.active ? <span className="tag green">Live</span> : <span className="tag">Hidden</span>}</td>
              <td className="right acts"><button className="link" onClick={() => open(p)}>Edit</button> <button className={`link ${p.active ? 'danger' : ''}`} onClick={() => patch(p, { active: !p.active })}>{p.active ? 'Hide' : 'Show'}</button></td>
            </tr>))}
            {!d.items.length && <tr><td colSpan="7" className="muted">No products match.</td></tr>}</tbody>
        </table>
      </div>
      <Pager page={d.page || 1} pages={d.pages} onPage={setPage} />
      <p className="muted small">Tip: edit price or stock right in the table. It saves when you leave the field. CSV columns: {COLS.join(', ')}.</p>
    </>
  );
}
