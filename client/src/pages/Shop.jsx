import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, rupee, waLink } from '../api';
import { useStore } from '../store';
import { useMeta } from '../hooks';
import { ProductCard, SkeletonGrid } from '../components';

export default function Shop() {
  const { settings } = useStore();
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, range: {} });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(false);
  const top = useRef();
  const qs = sp.toString();
  const slug = sp.get('category');
  const cat = cats.find((c) => c.slug === slug);
  const q = sp.get('q');
  const title = cat ? cat.name : q ? `Search: ${q}` : sp.get('popular') ? 'Popular parts' : 'All parts';
  useMeta(title, cat ? `Buy ${cat.name} wholesale for EV scooty. ${cat.count} items${cat.minPrice ? ` from ${rupee(cat.minPrice)}` : ''}. Pan-India dispatch.` : 'Browse all wholesale EV scooty spare parts.');

  useEffect(() => { api('/categories').then((c) => setCats(c.filter((x) => x.count > 0))).catch(() => {}); }, []);
  useEffect(() => {
    let live = true;
    setLoading(true);
    api(`/products?${qs}`).then((d) => live && setData(d)).catch(() => {}).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [qs]);

  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); n.delete('page'); setSp(n); };
  const page = Number(sp.get('page') || 1);
  const go = (p) => { const n = new URLSearchParams(sp); n.set('page', p); setSp(n); top.current?.scrollIntoView({ behavior: 'smooth' }); };
  const active = ['inStock', 'minPrice', 'maxPrice'].filter((k) => sp.get(k)).length;
  const [price, setPrice] = useState({ min: sp.get('minPrice') || '', max: sp.get('maxPrice') || '' });
  const applyPrice = () => { const n = new URLSearchParams(sp); price.min ? n.set('minPrice', price.min) : n.delete('minPrice'); price.max ? n.set('maxPrice', price.max) : n.delete('maxPrice'); n.delete('page'); setSp(n); };
  const reset = () => { setPrice({ min: '', max: '' }); setSp({}); };

  const catList = (<>
    <button className={!slug && !sp.get('popular') ? 'on' : ''} onClick={() => { const n = new URLSearchParams(); if (q) n.set('q', q); setSp(n); }}>All parts</button>
    <button className={sp.get('popular') ? 'on' : ''} onClick={() => set('popular', sp.get('popular') ? '' : '1')}>⭐ Popular</button>
    {cats.map((c) => <button key={c.id} className={slug === c.slug ? 'on' : ''} onClick={() => set('category', c.slug)}>{c.name} <small>{c.count}</small></button>)}
  </>);

  return (
    <div className="container shop" ref={top}>
      <aside className="side desk-only"><h4>Categories</h4>{catList}</aside>
      <section>
        <div className="cat-scroll mobile-only">{catList}</div>
        <div className="shop-head">
          <h2>{title}</h2>
          <p className="muted">
            {data.total} {data.total === 1 ? 'item' : 'items'}
            {data.range?.min != null && data.total > 0 && <> · {data.range.min === data.range.max ? rupee(data.range.min) : `${rupee(data.range.min)} – ${rupee(data.range.max)}`}</>}
            {q && <> · <button className="link" onClick={() => set('q', '')}>clear “{q}” ✕</button></>}
          </p>
        </div>
        <div className="toolbar">
          <button className="btn ghost" onClick={() => setFilters(!filters)} aria-expanded={filters}>⚙ Filters{active > 0 && <b className="dot">{active}</b>}</button>
          <label className="sortby">Sort <select value={sp.get('sort') || 'popular'} onChange={(e) => set('sort', e.target.value)}>
            <option value="popular">Popular</option><option value="new">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
          </select></label>
        </div>
        {filters && (
          <div className="card filters">
            <label className="check"><input type="checkbox" checked={!!sp.get('inStock')} onChange={(e) => set('inStock', e.target.checked ? '1' : '')} /> In stock only</label>
            <div className="price-range">
              <input type="number" inputMode="numeric" min="0" placeholder="Min ₹" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
              <span>–</span>
              <input type="number" inputMode="numeric" min="0" placeholder="Max ₹" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
              <button className="btn primary" onClick={applyPrice}>Apply</button>
            </div>
            <button className="link" onClick={reset}>Reset all</button>
          </div>
        )}
        {loading ? <SkeletonGrid /> : data.items.length === 0 ? (
          <div className="card pad empty">
            <h3>No parts found</h3>
            <p className="muted">Try a different word, or ask us. We stock more than what is listed.</p>
            <div className="row"><button className="btn ghost" onClick={reset}>Clear filters</button>
              <a className="btn primary" href={waLink(settings, `Hello Radhe EV, I am looking for: ${q || title}`)} target="_blank" rel="noreferrer">Ask on WhatsApp</a></div>
          </div>
        ) : <div className="grid">{data.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
        {data.pages > 1 && (
          <div className="pager">
            <button className="btn ghost" disabled={page <= 1} onClick={() => go(page - 1)}>← Prev</button>
            <span>{page} / {data.pages}</span>
            <button className="btn ghost" disabled={page >= data.pages} onClick={() => go(page + 1)}>Next →</button>
          </div>
        )}
        {cat && <p className="muted seo">Looking for more? <Link to="/shop">Browse all categories</Link>.</p>}
      </section>
    </div>
  );
}
