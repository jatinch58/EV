import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { rupee, waLink } from '../api';
import { useMeta } from '../hooks';
import { Qty, Thumb } from '../components';

export default function Cart() {
  const { cart, setQty, remove, clear, total, minOrder, issues, revalidate, settings, notify, setCart } = useStore();
  const nav = useNavigate();
  useMeta('Your cart');
  useEffect(() => { revalidate(); }, [revalidate]);
  if (!cart.length) return (
    <div className="container section empty-cart"><div className="big">🛒</div><h2>Your cart is empty</h2><p className="muted">Add parts from the catalog to get started.</p><Link className="btn primary lg" to="/shop">Browse catalog</Link></div>
  );
  const short = minOrder - total;
  const pct = Math.min(100, Math.round((total / minOrder) * 100));
  const blocked = cart.some((x) => issues[x.id]?.type === 'gone');
  const clearAll = () => {
    const saved = cart;
    clear();
    notify({ title: 'Cart cleared', sub: `${saved.length} items removed`, actionLabel: 'Undo', onAction: () => setCart(saved) }, 6000);
  };
  const quote = `Hello Radhe EV, please quote for:\n${cart.map((x) => `• ${x.name} × ${x.qty} ${x.unit}`).join('\n')}\nTotal approx ${rupee(total)}`;
  return (
    <div className="container section cartpage">
      <div>
        <div className="between"><h2>Cart <small className="muted">({cart.length} {cart.length === 1 ? 'item' : 'items'})</small></h2><button className="link danger" onClick={clearAll}>Clear cart</button></div>
        <div className={`card progress ${short <= 0 ? 'ok' : ''}`}>
          <div className="bar"><i style={{ width: `${pct}%` }} /></div>
          <p>{short > 0 ? <>Add <b>{rupee(short)}</b> more to reach the {rupee(minOrder)} minimum order.</> : <>✓ Minimum order of {rupee(minOrder)} reached.</>}</p>
        </div>
        {cart.map((x) => {
          const is = issues[x.id];
          return (
            <div className="card line" key={x.id}>
              <Link to={`/product/${x.slug || ''}`} className="line-img"><Thumb src={x.image} name={x.name} /></Link>
              <div className="line-main">
                <Link to={`/product/${x.slug || ''}`}><b>{x.name}</b></Link>
                <small className="muted">{rupee(x.price)} / {x.unit} · min {x.minQty}{x.packSize > 1 && ` · packs of ${x.packSize}`}</small>
                {is?.type === 'price' && <small className="warn">Price updated (was {rupee(is.from)})</small>}
                {is?.type === 'oos' && <small className="warn">Limited stock. Quantity may be reduced when we confirm.</small>}
                {is?.type === 'gone' && <small className="warn">No longer available. Please remove.</small>}
              </div>
              <Qty compact value={Number(x.qty) || x.minQty} min={x.minQty} step={x.packSize || 1} onChange={(v) => setQty(x.id, v)} />
              <b className="lt">{rupee(x.price * (Number(x.qty) || 0))}</b>
              <button className="icon-btn" onClick={() => remove(x.id)} aria-label={`Remove ${x.name}`}>✕</button>
            </div>
          );
        })}
      </div>
      <aside className="card summary">
        <h3>Summary</h3>
        <div className="sum"><span>Items total</span><b>{rupee(total)}</b></div>
        <p className="muted small">Packing &amp; freight are added in the final invoice.</p>
        {short > 0 && <p className="warn">Add {rupee(short)} more to continue.</p>}
        <button className="btn primary block lg" disabled={short > 0 || blocked} onClick={() => nav('/checkout')}>Proceed to checkout</button>
        <a className="btn ghost block" href={waLink(settings, quote)} target="_blank" rel="noreferrer">💬 Send cart on WhatsApp</a>
        <Link className="link" to="/shop">← Continue shopping</Link>
      </aside>
      <div className="sticky-buy no-print">
        <div><b>{rupee(total)}</b><small>{short > 0 ? `${rupee(short)} to minimum` : 'Ready to order'}</small></div>
        <button className="btn primary" disabled={short > 0 || blocked} onClick={() => nav('/checkout')}>Checkout</button>
      </div>
    </div>
  );
}
