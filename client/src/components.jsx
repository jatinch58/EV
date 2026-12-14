import { Link } from 'react-router-dom';
import { useStore } from './store';
import { rupee } from './api';

export function ProductCard({ p }) {
  const { add } = useStore();
  return (
    <div className="card product">
      <Link to={`/product/${p.slug}`} className="thumb">
        {p.image ? <img src={p.image} alt={p.name} /> : <span>{p.name[0]}</span>}
      </Link>
      <div className="pbody">
        <small className="muted">{p.category?.name}</small>
        <Link to={`/product/${p.slug}`} className="pname">{p.name}</Link>
        <div className="price">{rupee(p.price)} <small>/ {p.unit}</small></div>
        <small className="muted">Min. {p.minQty} {p.unit} · {p.stock > 0 ? 'In stock' : 'Out of stock'}</small>
        <button className="btn primary block" disabled={p.stock < 1} onClick={() => add(p)}>Add to Quote</button>
      </div>
    </div>
  );
}
