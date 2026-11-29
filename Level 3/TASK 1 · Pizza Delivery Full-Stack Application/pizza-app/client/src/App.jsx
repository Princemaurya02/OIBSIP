import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useApp } from './state.jsx';
import { Register, Login, AdminLogin, Forgot, Reset } from './pages/Auth.jsx';
import { Dashboard, Builder, Summary } from './pages/Shop.jsx';
import { Admin } from './pages/Admin.jsx';

function Guard({ role, children }) {
  const { user } = useApp();
  if (!user || user.role !== role) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />;
  return children;
}

function Header() {
  const { user, signOut, cart } = useApp();
  const nav = useNavigate();
  const out = () => { const admin = user?.role === 'admin'; signOut(); nav(admin ? '/admin/login' : '/login'); };
  const count = cart.reduce((s, i) => s + i.qty, 0);
  return (
    <header className="top">
      <Link to={user?.role === 'admin' ? '/admin' : '/'} className="brand">Ember &amp; Crust{user?.role === 'admin' && ' kitchen'}</Link>
      <nav>
        {user?.role === 'user' && <>
          <NavLink to="/" end>Menu</NavLink>
          <NavLink to="/build">Build your own</NavLink>
          <NavLink to="/summary">Your order{count > 0 && ` (${count})`}</NavLink>
        </>}
        {user ? <button className="link" onClick={out}>Sign out</button>
          : <><NavLink to="/login">Sign in</NavLink><NavLink to="/register">Create account</NavLink></>}
      </nav>
    </header>
  );
}

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<Forgot />} />
        <Route path="/reset-password/:token" element={<Reset />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/" element={<Guard role="user"><Dashboard /></Guard>} />
        <Route path="/build" element={<Guard role="user"><Builder /></Guard>} />
        <Route path="/summary" element={<Guard role="user"><Summary /></Guard>} />
        <Route path="/admin" element={<Guard role="admin"><Admin /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
