import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, rupee, waLink } from '../api';
import { useStore } from '../store';
import { useMeta } from '../hooks';
import { ProductCard, SkeletonGrid } from '../components';

function KitCard({ k }) {
  const { addMany, settings } = useStore();
  const [open, setOpen] = useState(false);
  const add = () => addMany(k.items.map((i) => ({ product: i, qty: i.qty })), k.name);
  const ask = `Hello Radhe EV, I am interested in the ${k.name} (${rupee(k.total)}). Please share details.`;
  return (
    <div className={`kit ${k.tone}`}>
      <small>{k.items.length} products</small>
      <b>{rupee(k.total)}</b>
      <span className="kit-name">{k.name}</span>
      {k.description && <p>{k.description}</p>}
      {open && <ul>{k.items.map((i) => <li key={i.productId}>{i.name} × {i.qty}</li>)}</ul>}
      <div className="kit-actions">
        <button className="btn light" onClick={add}>Add whole kit</button>
        <button className="btn outline" onClick={() => setOpen(!open)}>{open ? 'Hide items' : 'View items'}</button>
        <a className="btn outline" href={waLink(settings, ask)} target="_blank" rel="noreferrer">WhatsApp</a>
      </div>
    </div>
  );
}

const steps = [
  ['1', 'Add parts to cart', 'Pick parts and quantities. Mix any products to reach the minimum.'],
  ['2', 'Place the order', 'No account needed. Just your name, phone and delivery address.'],
  ['3', 'We confirm on WhatsApp', 'We confirm stock and final rate, then send the invoice with packing & freight.'],
  ['4', 'Pay & get it dispatched', 'Pay against the invoice. Pan-India transport/courier or pickup from our shop.'],
];

export default function Home() {
  const { settings: s, minOrder } = useStore();
  const [cats, setCats] = useState([]);
  const [home, setHome] = useState(null);
  const [kits, setKits] = useState([]);
  useMeta(null, `Wholesale EV scooty spare parts from Karol Bagh, Delhi. Controllers, converters, brake & body parts, startup kits. Minimum order ${rupee(minOrder)}. Pan-India dispatch.`);
  useEffect(() => {
    api('/categories').then((c) => setCats(c.filter((x) => x.count > 0))).catch(() => {});
    api('/home').then(setHome).catch(() => setHome({ popular: [], sections: [] }));
    api('/kits').then(setKits).catch(() => {});
  }, []);
  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <div>
            <span className="pill">Wholesale · Karol Bagh, Delhi</span>
            <h1>EV scooty spare parts, <em>straight from the market.</em></h1>
            <p>Chargers, controllers, converters, brake &amp; body parts. Start your spare parts business with a ready kit. Pan-India dispatch.</p>
            <div className="row"><Link className="btn primary lg" to="/shop">Browse catalog</Link><Link className="btn ghost lg" to="/shop?popular=1">Popular parts</Link></div>
            <ul className="trust"><li>Wholesale only</li><li>Min. order {rupee(minOrder)}</li><li>Pan-India dispatch</li></ul>
          </div>
          <div className="quick card">
            <h3>Need help finding a part?</h3>
            <a className="quick-row" href={waLink(s, 'Hello Radhe EV, I want to identify a part. I am sending its photo.')} target="_blank" rel="noreferrer"><i>📷</i><span><b>Search by photo</b><small>Send a photo on WhatsApp</small></span></a>
            <a className="quick-row" href={`tel:+91${s.phone1}`}><i>📞</i><span><b>Call {s.phone1}</b><small>{s.hours}</small></span></a>
            {s.catalogUrl && <a className="quick-row" href={s.catalogUrl} target="_blank" rel="noreferrer"><i>📄</i><span><b>Download catalog</b><small>Full price list (PDF)</small></span></a>}
          </div>
        </div>
      </section>

      {kits.length > 0 && (
        <section className="container section">
          <h2>Startup kits</h2>
          <p className="muted sub">Ready-made bundles to open or restock a spare parts shop. Add the whole kit in one tap.</p>
          <div className="kits">{kits.map((k) => <KitCard key={k.id} k={k} />)}</div>
        </section>
      )}

      <section className="container section">
        <h2>Shop by category</h2>
        <div className="cat-grid">
          {cats.map((c) => (
            <Link key={c.id} to={`/shop?category=${c.slug}`} className="cat-tile card">
              <div className="cat-img">{c.image ? <img src={c.image} alt="" loading="lazy" /> : <span>{c.name[0]}</span>}</div>
              <b>{c.name}</b><small className="muted">{c.count} {c.count === 1 ? 'item' : 'items'}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="between"><h2>Popular</h2><Link className="link" to="/shop?popular=1">View all →</Link></div>
        {!home ? <SkeletonGrid n={4} /> : <div className="grid">{home.popular.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
      </section>

      {home?.sections.map((sec) => (
        <section className="container section" key={sec.category.id}>
          <div className="between"><h2>{sec.category.name}</h2><Link className="link" to={`/shop?category=${sec.category.slug}`}>All {sec.count} →</Link></div>
          <div className="grid">{sec.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      ))}

      <section className="container section">
        <h2>How to order</h2>
        <div className="steps">{steps.map(([n, t, d]) => <div className="card step" key={n}><b>{n}</b><h4>{t}</h4><p className="muted">{d}</p></div>)}</div>
      </section>

      <section className="container section info-grid">
        <div className="card pad">
          <h3>Visit our shop</h3>
          <p>{s.address}</p><p>🕒 {s.hours}</p>
          <p>📞 <a href={`tel:+91${s.phone1}`}>{s.phone1}</a>{s.phone2 && <>, <a href={`tel:+91${s.phone2}`}>{s.phone2}</a></>}</p>
          {s.mapUrl && <a className="btn ghost" href={s.mapUrl} target="_blank" rel="noreferrer">📍 Get directions</a>}
        </div>
        <div className="card pad faq">
          <h3>Wholesale FAQ</h3>
          <details><summary>What is the minimum order?</summary><p>{rupee(minOrder)} in total. You can mix any products.</p></details>
          <details><summary>Do you sell single pieces (retail)?</summary><p>No. We are wholesale only. Each part has a minimum quantity shown on its page.</p></details>
          <details><summary>Do you deliver all over India?</summary><p>Yes, by transport or courier. You can also pick up from our Karol Bagh shop. Packing &amp; freight are added in the final invoice.</p></details>
          <details><summary>How do I pay?</summary><p>After you place the order we confirm stock and rate on WhatsApp and share an invoice. You pay against that invoice.</p></details>
          <details><summary>When is the shop open?</summary><p>{s.hours}</p></details>
        </div>
      </section>
    </>
  );
}
