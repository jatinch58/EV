import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, rupee, startQty, waLink } from '../api';
import { useStore } from '../store';
import { useMeta } from '../hooks';
import { Breadcrumbs, ProductCard, Qty, StockBadge, Thumb } from '../components';

export default function Product() {
  const { slug } = useParams();
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  const [pic, setPic] = useState(0);
  const { add, settings, minOrder, notify } = useStore();
  useEffect(() => {
    setP(null); setErr(''); setPic(0);
    api(`/products/${slug}`).then((d) => { setP(d); setQty(startQty(d)); }).catch((e) => setErr(e.message));
  }, [slug]);

  const jsonLd = useMemo(() => p && ({
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || p.name,
    image: p.image ? [new URL(p.image, location.origin).href] : undefined, category: p.category.name,
    offers: { '@type': 'Offer', priceCurrency: 'INR', price: p.price, availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: location.href },
  }), [p]);
  useMeta(p ? `${p.name} Wholesale Price ${rupee(p.price)}/${p.unit}` : 'Product', p ? `${p.name} wholesale price ${rupee(p.price)} per ${p.unit}. Minimum ${p.minQty} ${p.unit}, pan-India dispatch from Karol Bagh, Delhi.` : undefined, jsonLd);

  if (err) return <div className="container section"><h2>Product not found</h2><p className="muted">{err}</p><Link className="btn primary" to="/shop">Browse catalog</Link></div>;
  if (!p) return <div className="container section pdp skel"><div className="bigthumb" /><div><i /><i /><i className="s" /></div></div>;

  const pics = [...new Set([p.image, ...(p.images || [])].filter(Boolean))];
  const needForMin = Math.ceil(minOrder / p.price);
  const msg = `Hello Radhe EV, I want the rate/availability for: ${p.name} (${location.href})`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: p.name, url: location.href });
      else { await navigator.clipboard.writeText(location.href); notify({ title: 'Link copied', sub: p.name }); }
    } catch { /* user cancelled */ }
  };
  const addBtn = <button className="btn primary lg" disabled={!p.inStock} onClick={() => add(p, qty)}>{p.inStock ? `Add to Cart · ${rupee(p.price * qty)}` : 'Out of stock'}</button>;

  return (
    <div className="container section">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: p.category.name, to: `/shop?category=${p.category.slug}` }, { label: p.name }]} />
      <div className="pdp">
        <div>
          <Thumb src={pics[pic]} name={p.name} className="card bigthumb" />
          {pics.length > 1 && <div className="thumbs">{pics.map((src, i) => <button key={src} className={i === pic ? 'on' : ''} onClick={() => setPic(i)} aria-label={`Image ${i + 1}`}><img src={src} alt="" loading="lazy" /></button>)}</div>}
        </div>
        <div>
          <Link className="muted" to={`/shop?category=${p.category.slug}`}>{p.category.name}</Link>
          <h1>{p.name}</h1>
          <div className="price xl">{rupee(p.price)} <small>/ {p.unit}</small></div>
          <div className="row"><StockBadge p={p} /><span className="muted">Min. order qty: <b>{p.minQty} {p.unit}</b>{p.packSize > 1 && <> · sold in packs of <b>{p.packSize}</b></>}</span></div>
          {p.description && <p className="muted desc">{p.description}</p>}
          <table className="spec"><tbody>
            <tr><th>Minimum quantity</th><td>{p.minQty} {p.unit}</td></tr>
            {p.packSize > 1 && <tr><th>Pack size</th><td>{p.packSize} {p.unit}</td></tr>}
            <tr><th>Minimum total order</th><td>{rupee(minOrder)} (mix any products{p.price > 0 && `, about ${needForMin} ${p.unit} of this item`})</td></tr>
            <tr><th>Dispatch</th><td>Pan-India transport/courier or pickup from shop</td></tr>
          </tbody></table>
          <div className="buy">
            {p.inStock && <Qty value={qty} min={p.minQty} step={p.packSize} onChange={setQty} />}
            <div className="buy-btns">{addBtn}</div>
          </div>
          <div className="row">
            <a className="btn ghost" href={waLink(settings, msg)} target="_blank" rel="noreferrer">💬 WhatsApp for rate</a>
            <button className="btn ghost" onClick={share}>↗ Share</button>
          </div>
        </div>
      </div>

      {p.inStock && (
        <div className="sticky-buy no-print">
          <div><b>{rupee(p.price * qty)}</b><small>{qty} {p.unit}</small></div>
          <button className="btn primary" onClick={() => add(p, qty)}>Add to Cart</button>
        </div>
      )}

      {p.related.length > 0 && (
        <section className="related">
          <h2>More in {p.category.name}</h2>
          <div className="grid">{p.related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </div>
  );
}
