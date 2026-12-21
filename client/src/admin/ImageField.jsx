import { useRef, useState } from 'react';
import { upload } from '../api';

// Upload a file or paste a link. value = url string; onChange(url)
export function ImageField({ value, onChange, label = 'Image' }) {
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setBusy(true); setErr('');
    try { onChange(await upload(file)); } catch (er) { setErr(er.message); } finally { setBusy(false); }
  };
  return (
    <div className="imgfield">
      <div className="imgprev">{value ? <img src={value} alt="" /> : <span>{label}</span>}</div>
      <div className="grow">
        <div className="row">
          <button type="button" className="btn ghost" onClick={() => ref.current.click()} disabled={busy}>{busy ? 'Uploading…' : '⬆ Upload'}</button>
          {value && <button type="button" className="link danger" onClick={() => onChange('')}>Remove</button>}
          <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
        </div>
        <input placeholder="…or paste an image link" value={value || ''} onChange={(e) => onChange(e.target.value)} />
        {err && <small className="warn">{err}</small>}
      </div>
    </div>
  );
}
