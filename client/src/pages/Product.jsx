import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, rupee } from '../api';
import { useStore } from '../store';

export default function Product() {
  const { slug } = useParams();
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  const { add } = useStore();
  const nav = useNavigate();
  useEffect(() => { api(`/products/${slug}`).then((d) => { setP(d); setQty(d.minQty); }).catch((e) => setErr(e.message)); }, [slug]);
  if (err) return <div className="container section"><p>{err}</p></div>;
  if (!p) return <div className="container section"><p className="muted">Loading…</p></div>;
  return (
    <div className="container section pdp">
      <div className="card bigthumb">{p.image ? <img src={p.image} alt={p.name} /> : <span>{p.name[0]}</span>}</div>
      <div>
        <small className="muted">{p.category.name}</small>
        <h1>{p.name}</h1>
        <div className="price xl">{rupee(p.price)} <small>/ {p.unit}</small></div>
        <p className="muted">{p.description}</p>
        <p>Min. order qty: <b>{p.minQty} {p.unit}</b> · {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</p>
        <div className="row">
          <input className="qty" type="number" min={p.minQty} max={p.stock} value={qty} onChange={(e) => setQty(Math.max(p.minQty, Number(e.target.value) || p.minQty))} />
          <button className="btn primary lg" disabled={p.stock < 1} onClick={() => { add(p, qty); nav('/cart'); }}>Add to Quote</button>
        </div>
      </div>
    </div>
  );
}
