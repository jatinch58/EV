import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ProductCard } from '../components';

const kits = [
  { name: 'Basic Kit', price: '₹30,000', note: 'Starting from', tone: 'a' },
  { name: 'Standard Kit', price: 'Mid-range', note: 'Investment', tone: 'b' },
  { name: 'Premium Kit', price: '₹1,00,000', note: 'Up to', tone: 'c' },
];

export default function Home() {
  const [cats, setCats] = useState([]);
  const [popular, setPopular] = useState([]);
  useEffect(() => {
    api('/categories').then(setCats).catch(() => {});
    api('/products?popular=1&limit=8').then((d) => setPopular(d.items)).catch(() => {});
  }, []);
  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <div>
            <span className="pill">Wholesale · Karol Bagh, Delhi</span>
            <h1>EV scooty spare parts, <em>straight from the market.</em></h1>
            <p>490+ parts: chargers, controllers, converters, brake &amp; body parts. Start your spare parts business from ₹30,000. Pan-India dispatch.</p>
            <div className="row"><Link className="btn primary lg" to="/shop">Browse catalog</Link><Link className="btn ghost lg" to="/shop?popular=1">Popular parts</Link></div>
            <ul className="trust"><li>Business-ready stock</li><li>Better profit margins</li><li>Retail &amp; wholesale</li></ul>
          </div>
          <div className="kits">
            {kits.map((k) => (
              <Link to="/shop" key={k.name} className={`kit ${k.tone}`}>
                <small>{k.note}</small><b>{k.price}</b><span>{k.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="container section">
        <h2>Shop by category</h2>
        <div className="chips">
          {cats.map((c) => <Link key={c.id} to={`/shop?category=${c.slug}`} className="chip"><i>{c.name[0]}</i>{c.name}</Link>)}
        </div>
      </section>
      <section className="container section">
        <h2>Popular</h2>
        <div className="grid">{popular.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>
    </>
  );
}
