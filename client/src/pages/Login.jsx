import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const { login } = useStore();
  const nav = useNavigate();
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const body = mode === 'login' ? { email: f.email, password: f.password } : f;
      const d = await api(`/auth/${mode}`, { method: 'POST', body });
      login(d.token, d.user);
      nav(d.user.role === 'ADMIN' ? '/admin' : '/');
    } catch (e) { setErr(e.message); }
  };
  return (
    <form className="card auth" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
      {mode === 'register' && <><input autoComplete="name" placeholder="Full name" value={f.name} onChange={on('name')} required /><input type="tel" inputMode="tel" autoComplete="tel" placeholder="Phone" value={f.phone} onChange={on('phone')} /></>}
      <input type="email" autoComplete="email" placeholder="Email" value={f.email} onChange={on('email')} required />
      <input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Password (min 6)" value={f.password} onChange={on('password')} required minLength={6} />
      {err && <p className="warn">{err}</p>}
      <button className="btn primary block lg">{mode === 'login' ? 'Login' : 'Sign up'}</button>
      <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New here? Create an account' : 'Have an account? Login'}
      </button>
    </form>
  );
}
