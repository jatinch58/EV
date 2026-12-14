import { NavLink, Routes, Route } from 'react-router-dom';
import Dashboard from './Dashboard';
import Products from './Products';
import AdminOrders from './AdminOrders';
import Users from './Users';

export default function AdminLayout() {
  return (
    <div className="container admin">
      <aside className="side">
        <h4>Admin</h4>
        <NavLink end to="/admin">Dashboard</NavLink>
        <NavLink to="/admin/products">Products</NavLink>
        <NavLink to="/admin/orders">Orders</NavLink>
        <NavLink to="/admin/users">Customers</NavLink>
      </aside>
      <section>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="users" element={<Users />} />
        </Routes>
      </section>
    </div>
  );
}
