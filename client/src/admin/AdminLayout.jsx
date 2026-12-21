import { NavLink, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './Dashboard';
import Products from './Products';
import Categories from './Categories';
import AdminOrders from './AdminOrders';
import Users from './Users';
import Kits from './Kits';
import Messages from './Messages';
import Settings from './Settings';

const TABS = [['/admin', 'Dashboard', '📊'], ['/admin/products', 'Products', '📦'], ['/admin/categories', 'Categories', '🗂'], ['/admin/orders', 'Orders', '🧾'],
  ['/admin/users', 'Customers', '👥'], ['/admin/kits', 'Kits', '🎁'], ['/admin/messages', 'Messages', '✉️'], ['/admin/settings', 'Settings', '⚙️']];

export default function AdminLayout() {
  return (
    <div className="container admin">
      <aside className="side admin-nav">
        <h4>Admin</h4>
        {TABS.map(([to, label, icon]) => <NavLink key={to} end={to === '/admin'} to={to}><i>{icon}</i>{label}</NavLink>)}
        <Link to="/" className="back">← View store</Link>
      </aside>
      <section className="admin-main">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="categories" element={<Categories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="users" element={<Users />} />
          <Route path="kits" element={<Kits />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<Settings />} />
        </Routes>
      </section>
    </div>
  );
}
