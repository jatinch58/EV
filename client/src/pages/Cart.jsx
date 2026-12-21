import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { rupee } from '../api';

export const MIN_ORDER = 5000;

export default function Cart() {
  const { cart, setQty, remove, total } = useStore();
  const nav = useNavigate();
  if (!cart.length) return <div className="container section"><h2>Your cart is empty</h2><Link className="btn primary" to="/shop">Browse catalog</Link></div>;
  const short = MIN_ORDER - total;
  const badQty = cart.some((x) => !(Number(x.qty) >= x.minQty));
  return (
    <div className="container section cartpage">
      <div>
        <h2>Cart</h2>
        {cart.map((x) => (
          <div className="card line" key={x.id}>
            <div className="grow l-info"><b>{x.name}</b><br /><small className="muted">{rupee(x.price)} / {x.unit} · min {x.minQty}</small></div>
            <div className="l-qty">
              <div className="stepper">
                <button type="button" aria-label="Decrease" onClick={() => setQty(x.id, Math.max(x.minQty, (Number(x.qty) || 0) - 1))}>−</button>
                <input className="qty" type="number" inputMode="numeric" min={x.minQty} value={x.qty}
                  onChange={(e) => setQty(x.id, e.target.value === '' ? '' : Math.floor(Number(e.target.value)))} />
                <button type="button" aria-label="Increase" onClick={() => setQty(x.id, (Number(x.qty) || 0) + 1)}>+</button>
              </div>
              {!(Number(x.qty) >= x.minQty) && <p className="warn" style={{ margin: '4px 0 0' }}>Minimum quantity required ({x.minQty})</p>}
            </div>
            <b className="lt">{rupee(x.price * (Number(x.qty) || 0))}</b>
            <button className="btn ghost l-rm" onClick={() => remove(x.id)} aria-label="Remove">✕</button>
          </div>
        ))}
      </div>
      <aside className="card summary sticky-sum">
        <h3>Summary</h3>
        <div className="sum"><span>Total</span><b>{rupee(total)}</b></div>
        {badQty && <p className="warn">Minimum quantity required</p>}
        {short > 0 && <p className="warn">Add {rupee(short)} more to reach the ₹5,000 minimum order.</p>}
        <button className="btn primary block lg" disabled={short > 0 || badQty} onClick={() => nav('/checkout')}>Proceed to checkout</button>
      </aside>
    </div>
  );
}
