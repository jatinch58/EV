import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api, waLink } from '../api';
import { useStore } from '../store';
import { useMeta } from '../hooks';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const { login, settings } = useStore();
  const nav = useNavigate();
  const { state } = useLocation();
  useMeta(mode === 'login' ? 'Login' : 'Create account');
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const body = mode === 'login' ? { email: f.email, password: f.password } : f;
      const d = await api(`/auth/${mode}`, { method: 'POST', body });
      login(d.token, d.user);
      nav(state?.from || (d.user.role === 'ADMIN' ? '/admin' : '/'), { replace: true });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <form className="card auth" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
      {mode === 'register' && <><input placeholder="Full name" autoComplete="name" value={f.name} onChange={on('name')} required /><input placeholder="Phone" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={on('phone')} /></>}
      <input type="email" placeholder="Email" autoComplete="email" value={f.email} onChange={on('email')} required />
      <div className="pw"><input type={show ? 'text' : 'password'} placeholder="Password (min 6)" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={on('password')} required minLength={6} />
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div>
      {err && <p className="warn" role="alert">{err}</p>}
      <button className="btn primary block lg" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Sign up'}</button>
      <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
        {mode === 'login' ? 'New here? Create an account' : 'Have an account? Login'}
      </button>
      {mode === 'login' && <a className="link center" href={waLink(settings, 'Hello Radhe EV, I forgot my password. Please help me reset it.')} target="_blank" rel="noreferrer">Forgot password? Message us on WhatsApp</a>}
    </form>
  );
}
