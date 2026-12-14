import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ProductCard } from '../components';

export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const qs = sp.toString();

  useEffect(() => { api('/categories').then(setCats).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    api(`/products?${qs}`).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [qs]);

  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); n.delete('page'); setSp(n); };
  const page = Number(sp.get('page') || 1);

  return (
    <div className="container shop">
      <aside className="side">
        <h4>Categories</h4>
        <button className={!sp.get('category') && !sp.get('popular') ? 'on' : ''} onClick={() => { setSp({}); }}>All parts</button>
        <button className={sp.get('popular') ? 'on' : ''} onClick={() => set('popular', sp.get('popular') ? '' : '1')}>⭐ Popular</button>
        {cats.map((c) => <button key={c.id} className={sp.get('category') === c.slug ? 'on' : ''} onClick={() => set('category', c.slug)}>{c.name}</button>)}
      </aside>
      <section>
        <div className="toolbar">
          <span className="muted">{data.total} parts{sp.get('q') && <> for “{sp.get('q')}”</>}</span>
          <select value={sp.get('sort') || 'new'} onChange={(e) => set('sort', e.target.value)}>
            <option value="new">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
          </select>
        </div>
        {loading ? <p className="muted">Loading…</p> : data.items.length === 0 ? <p className="muted">No parts found.</p> :
          <div className="grid">{data.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
        {data.pages > 1 && (
          <div className="pager">
            <button className="btn ghost" disabled={page <= 1} onClick={() => setSp((s) => { const n = new URLSearchParams(s); n.set('page', page - 1); return n; })}>Prev</button>
            <span>{page} / {data.pages}</span>
            <button className="btn ghost" disabled={page >= data.pages} onClick={() => setSp((s) => { const n = new URLSearchParams(s); n.set('page', page + 1); return n; })}>Next</button>
          </div>
        )}
      </section>
    </div>
  );
}
