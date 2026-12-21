import { useEffect, useState } from 'react';
import { api } from '../api';
import { useStore } from '../store';

const FIELDS = [
  ['minOrder', 'Minimum order value (₹)', 'number', 'Customers cannot check out below this. Applies to the cart, checkout and server.'],
  ['announcement', 'Top banner text', 'text'],
  ['phone1', 'Phone number 1', 'tel'], ['phone2', 'Phone number 2', 'tel'],
  ['whatsapp', 'WhatsApp number (with country code)', 'tel', 'Example: 919289991920'],
  ['address', 'Shop address', 'text'], ['hours', 'Opening hours', 'text'],
  ['mapUrl', 'Google Maps link', 'url'], ['reviewUrl', 'Google review link', 'url'], ['catalogUrl', 'Catalog PDF link', 'url', 'Shows a “Download catalog” button when filled.'],
];

export default function Settings() {
  const { notify } = useStore();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/admin/settings').then(setF); }, []);
  if (!f) return <p className="muted">Loading…</p>;
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { setF(await api('/admin/settings', { method: 'PUT', body: f })); notify({ title: 'Settings saved', sub: 'Reload the store to see changes everywhere.' }, 3500); }
    catch (er) { notify({ title: 'Could not save', sub: er.message }, 5000); } finally { setBusy(false); }
  };
  return (
    <>
      <h2>Store settings</h2>
      <form className="card form" onSubmit={save}>
        {FIELDS.map(([k, label, type, help]) => (
          <label className="field" key={k}><span>{label}</span>
            <input type={type} inputMode={type === 'number' || type === 'tel' ? 'numeric' : undefined} min={type === 'number' ? 0 : undefined} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
            {help && <small className="muted">{help}</small>}</label>
        ))}
        <button className="btn primary lg" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </>
  );
}
