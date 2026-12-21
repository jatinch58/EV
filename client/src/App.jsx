import { Routes, Route, Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import { useStore } from './store';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Login from './pages/Login';
import AdminLayout from './admin/AdminLayout';

function Header() {
  const { user, logout, count } = useStore();
  const nav = useNavigate();
  const firstName = (user?.name || '').trim().split(/\s+/)[0] || 'User';
  return (
    <header className="header">
      <div className="container header-in">
        <Link to="/" className="logo"><span className="bolt">⚡</span> RADHE EV <small>Karol Bagh, Delhi</small></Link>
        <nav className="nav">
          <NavLink to="/shop">Catalog</NavLink>
          <NavLink to="/shop?popular=1">Popular</NavLink>
          {user && <NavLink to="/orders">My Orders</NavLink>}
          {user?.role === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <form className="search" onSubmit={(e) => { e.preventDefault(); nav(`/shop?q=${encodeURIComponent(e.target.q.value)}`); }}>
          <input name="q" type="search" enterKeyHint="search" placeholder="Search parts…" />
        </form>
        <div className="actions">
          {user ? <button className="btn ghost" onClick={logout}>Logout</button> : <Link className="btn ghost" to="/login">Login</Link>}
          <Link to="/cart" className="btn primary cart-top">Cart <b>{count}</b></Link>
          {user && (
            <div className="profile" title={user.name}>
              <span className="avatar">{firstName[0]?.toUpperCase()}</span>
              <span className="pfname">{firstName}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function BottomNav() {
  const { user, count } = useStore();
  const tab = ({ isActive }) => (isActive ? 'tab active' : 'tab');
  return (
    <nav className="bottomnav" aria-label="Main">
      <NavLink end to="/" className={tab}><span className="ti">🏠</span>Home</NavLink>
      <NavLink to="/shop" className={tab}><span className="ti">🔧</span>Shop</NavLink>
      <NavLink to="/cart" className={tab}><span className="ti">🛒{count > 0 && <em>{count}</em>}</span>Cart</NavLink>
      {user ? <NavLink to="/orders" className={tab}><span className="ti">📦</span>Orders</NavLink> : <NavLink to="/login" className={tab}><span className="ti">👤</span>Login</NavLink>}
      {user?.role === 'ADMIN' && <NavLink to="/admin" className={tab}><span className="ti">⚙️</span>Admin</NavLink>}
    </nav>
  );
}

export const Guard = ({ admin, children }) => {
  const { user, ready } = useStore();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/checkout" element={<Guard><Checkout /></Guard>} />
          <Route path="/orders" element={<Guard><Orders /></Guard>} />
          <Route path="/admin/*" element={<Guard admin><AdminLayout /></Guard>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <BottomNav />
      <footer className="footer"><div className="container">© {new Date().getFullYear()} Radhe EV · Wholesale EV scooty spare parts · Min. order ₹5,000 · Pan-India dispatch</div></footer>
    </>
  );
}
