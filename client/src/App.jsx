import { useEffect, useState } from 'react';
import { Routes, Route, Link, NavLink, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useStore } from './store';
import { FloatingContact } from './components';
import { rupee, waLink } from './api';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderDone from './pages/OrderDone';
import Orders from './pages/Orders';
import Track from './pages/Track';
import Login from './pages/Login';
import { About, Contact, Complaint, Terms, Privacy } from './pages/Info';
import Invoice from './pages/Invoice';
import AdminLayout from './admin/AdminLayout';

function SearchBox({ onDone }) {
  const nav = useNavigate();
  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); const q = e.target.q.value.trim(); nav(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop'); onDone?.(); }}>
      <input name="q" type="search" placeholder="Search parts…" aria-label="Search parts" enterKeyHint="search" />
    </form>
  );
}

function Header({ onMenu }) {
  const { user, logout, qtyTotal } = useStore();
  const firstName = (user?.name || '').trim().split(/\s+/)[0] || 'User';
  return (
    <header className="header no-print">
      <div className="container header-in">
        <button className="icon-btn menu-btn" aria-label="Open menu" onClick={onMenu}>☰</button>
        <Link to="/" className="logo"><span className="bolt">⚡</span> RADHE EV <small>Karol Bagh, Delhi</small></Link>
        <nav className="nav">
          <NavLink to="/shop" end>Catalog</NavLink>
          <NavLink to="/shop?popular=1">Popular</NavLink>
          <NavLink to="/track">Track order</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          {user && <NavLink to="/orders">My Orders</NavLink>}
          {user?.role === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="desk-search"><SearchBox /></div>
        <div className="actions">
          {user ? <button className="btn ghost desk-only" onClick={logout}>Logout</button> : <Link className="btn ghost desk-only" to="/login">Login</Link>}
          <Link to="/cart" className="btn primary cart-btn" aria-label="Cart">🛒 <span className="desk-only">Cart</span> <b>{qtyTotal > 99 ? '99+' : qtyTotal}</b></Link>
          {user && (
            <Link to="/orders" className="profile" title={user.name}>
              <span className="avatar">{firstName[0]?.toUpperCase()}</span>
              <span className="pfname">{firstName}</span>
            </Link>
          )}
        </div>
      </div>
      <div className="mobile-search container"><SearchBox /></div>
    </header>
  );
}

function Drawer({ open, onClose }) {
  const { user, logout, settings: s } = useStore();
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  if (!open) return null;
  // NavLink ignores query strings, so links like /shop?popular=1 would always look active
  const L = (to, label) => (to.includes('?') ? <Link key={to} to={to} onClick={onClose}>{label}</Link> : <NavLink key={to} to={to} end onClick={onClose}>{label}</NavLink>);
  return (
    <div className="drawer-wrap no-print" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Menu">
        <div className="between"><b>Menu</b><button className="icon-btn" aria-label="Close menu" onClick={onClose}>✕</button></div>
        {L('/', <>Home</>)}{L('/shop', <>All parts</>)}{L('/shop?popular=1', <>⭐ Popular</>)}
        {L('/cart', <>Cart</>)}{L('/track', <>Track order</>)}
        {user && L('/orders', <>My orders</>)}
        {user?.role === 'ADMIN' && L('/admin', <>Admin panel</>)}
        <hr />
        {L('/about', <>About us</>)}{L('/contact', <>Contact</>)}{L('/complaint', <>Complaint</>)}{L('/terms', <>Terms &amp; conditions</>)}{L('/privacy', <>Privacy</>)}
        <hr />
        <a href={`tel:+91${s.phone1}`}>📞 Call {s.phone1}</a>
        <a href={waLink(s, 'Hello Radhe EV, I want to enquire about spare parts.')} target="_blank" rel="noreferrer">💬 WhatsApp</a>
        {s.catalogUrl && <a href={s.catalogUrl} target="_blank" rel="noreferrer">📄 Download catalog</a>}
        <hr />
        {user ? <button className="drawer-btn" onClick={() => { logout(); onClose(); }}>Logout ({user.name.split(' ')[0]})</button> : L('/login', 'Login / Sign up')}
      </aside>
    </div>
  );
}

function BottomNav({ onMenu }) {
  const { user, qtyTotal } = useStore();
  return (
    <nav className="bottom-nav no-print" aria-label="Main">
      <NavLink to="/" end><i>🏠</i>Home</NavLink>
      <NavLink to="/shop"><i>🔍</i>Shop</NavLink>
      <NavLink to="/cart"><i>🛒{qtyTotal > 0 && <em>{qtyTotal > 99 ? '99+' : qtyTotal}</em>}</i>Cart</NavLink>
      <NavLink to={user ? '/orders' : '/track'}><i>📦</i>Orders</NavLink>
      <button onClick={onMenu}><i>☰</i>More</button>
    </nav>
  );
}

function Footer() {
  const { settings: s, minOrder } = useStore();
  return (
    <footer className="footer no-print">
      <div className="container foot-grid">
        <div>
          <div className="logo"><span className="bolt">⚡</span> RADHE EV</div>
          <p>Wholesale EV scooty spare parts. Min. order {rupee(minOrder)} · Pan-India dispatch.</p>
        </div>
        <div>
          <h4>Visit / call us</h4>
          <p>{s.address}</p>
          <p>{s.hours}</p>
          <p><a href={`tel:+91${s.phone1}`}>{s.phone1}</a>{s.phone2 && <> · <a href={`tel:+91${s.phone2}`}>{s.phone2}</a></>}</p>
          {s.mapUrl && <p><a href={s.mapUrl} target="_blank" rel="noreferrer">📍 Open in Google Maps</a></p>}
          {s.reviewUrl && <p><a href={s.reviewUrl} target="_blank" rel="noreferrer">⭐ Review us on Google</a></p>}
        </div>
        <div>
          <h4>Help</h4>
          <Link to="/track">Track order</Link><Link to="/complaint">Complaint</Link><Link to="/contact">Contact</Link><Link to="/about">About us</Link>
        </div>
        <div>
          <h4>Policies</h4>
          <Link to="/terms">Terms &amp; conditions</Link><Link to="/privacy">Privacy policy</Link>
        </div>
      </div>
      <div className="container copy">© {new Date().getFullYear()} Radhe EV · Karol Bagh, Delhi</div>
    </footer>
  );
}

export const Guard = ({ admin, children }) => {
  const { user, ready } = useStore();
  const loc = useLocation();
  if (!ready) return <div className="container section muted">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (admin && user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  const { settings: s, minOrder } = useStore();
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  const isAdmin = loc.pathname.startsWith('/admin');
  const bare = loc.pathname.startsWith('/invoice');
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [loc.pathname]);
  if (bare) return <Routes><Route path="/invoice/:id" element={<Guard><Invoice /></Guard>} /></Routes>;
  return (
    <div className={isAdmin ? 'is-admin' : ''}>
      <div className="topbar no-print"><div className="container">{s.announcement} · Min. order {rupee(minOrder)}</div></div>
      <Header onMenu={() => setMenu(true)} />
      <Drawer open={menu} onClose={() => setMenu(false)} />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:id" element={<OrderDone />} />
          <Route path="/track" element={<Track />} />
          <Route path="/orders" element={<Guard><Orders /></Guard>} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/complaint" element={<Complaint />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/admin/*" element={<Guard admin><AdminLayout /></Guard>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <FloatingContact />}
      {!isAdmin && <BottomNav onMenu={() => setMenu(true)} />}
    </div>
  );
}
