import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, rupee, waLink } from '../api';
import { useStore } from '../store';
import { useMeta } from '../hooks';

function EnquiryForm({ type }) {
  const [f, setF] = useState({ name: '', phone: '', orderId: '', message: '' });
  const [state, setState] = useState({ busy: false, done: false, err: '' });
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setState({ busy: true, done: false, err: '' });
    try {
      await api('/enquiries', { method: 'POST', body: { type, name: f.name, phone: f.phone, message: f.message, ...(f.orderId && { orderId: Number(f.orderId) }) } });
      setState({ busy: false, done: true, err: '' }); setF({ name: '', phone: '', orderId: '', message: '' });
    } catch (e) { setState({ busy: false, done: false, err: e.message }); }
  };
  if (state.done) return <div className="card pad success"><div className="tick">✓</div><h3>Thanks! We have received your message.</h3><p className="muted">We will call or WhatsApp you shortly.</p></div>;
  return (
    <form className="card form" onSubmit={submit}>
      <input placeholder="Your name" autoComplete="name" value={f.name} onChange={on('name')} required minLength={2} />
      <input placeholder="Mobile number" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={on('phone')} required minLength={10} />
      {type === 'COMPLAINT' && <input placeholder="Order number (if any)" inputMode="numeric" value={f.orderId} onChange={(e) => setF({ ...f, orderId: e.target.value.replace(/\D/g, '') })} />}
      <textarea placeholder={type === 'COMPLAINT' ? 'Describe the problem…' : 'How can we help?'} rows={5} value={f.message} onChange={on('message')} required minLength={5} />
      {state.err && <p className="warn" role="alert">{state.err}</p>}
      <button className="btn primary block lg" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}

export function About() {
  const { settings: s, minOrder } = useStore();
  useMeta('About us', 'Radhe EV is a wholesale supplier of EV scooty spare parts in Karol Bagh, Delhi.');
  return (
    <div className="container section narrow prose">
      <h1>About Radhe EV</h1>
      <p>Radhe EV supplies EV scooty spare parts to shopkeepers, mechanics and new spare-parts businesses from our market in {s.address}. We are <b>wholesale only</b>: controllers, converters, chargers, brake parts, body parts, accessories and more, with a minimum order of {rupee(minOrder)}.</p>
      <h3>Why order from us</h3>
      <ul><li>One place for hundreds of fast-moving EV scooty parts</li><li>Ready-made startup kits to open or restock a shop</li><li>Pan-India dispatch by transport or courier</li><li>Visit the shop, or order online and pick up</li></ul>
      <p>{s.hours}</p>
      <div className="row"><Link className="btn primary" to="/shop">Browse catalog</Link><Link className="btn ghost" to="/contact">Contact us</Link></div>
    </div>
  );
}

export function Contact() {
  const { settings: s } = useStore();
  useMeta('Contact us', 'Call, WhatsApp or visit Radhe EV in Karol Bagh, Delhi.');
  return (
    <div className="container section contact">
      <div>
        <h2>Contact us</h2>
        <div className="card pad contact-card">
          <p>📍 {s.address}</p><p>🕒 {s.hours}</p>
          <p>📞 <a href={`tel:+91${s.phone1}`}>{s.phone1}</a>{s.phone2 && <>, <a href={`tel:+91${s.phone2}`}>{s.phone2}</a></>}</p>
          <div className="row"><a className="btn primary" href={waLink(s, 'Hello Radhe EV, I want to enquire about spare parts.')} target="_blank" rel="noreferrer">💬 WhatsApp</a>
            {s.mapUrl && <a className="btn ghost" href={s.mapUrl} target="_blank" rel="noreferrer">📍 Directions</a>}</div>
        </div>
      </div>
      <div><h2>Send us a message</h2><EnquiryForm type="CONTACT" /></div>
    </div>
  );
}

export function Complaint() {
  useMeta('Complaint', 'Raise a complaint about an order with Radhe EV.');
  return (
    <div className="container section narrow">
      <h2>Raise a complaint</h2>
      <p className="muted">Sorry for the trouble. Tell us what went wrong. Add your order number if you have one.</p>
      <EnquiryForm type="COMPLAINT" />
    </div>
  );
}

export function Terms() {
  const { minOrder, settings: s } = useStore();
  useMeta('Terms & conditions');
  return (
    <div className="container section narrow prose">
      <h1>Terms &amp; conditions</h1>
      <ol>
        <li><b>Wholesale only.</b> We sell to businesses and do not do single-piece retail. Each product has a minimum quantity.</li>
        <li><b>Minimum order.</b> The total order value must be at least {rupee(minOrder)}. You can mix products.</li>
        <li><b>Rates &amp; stock.</b> Prices shown can change with the market. Final rate and availability are confirmed by us on WhatsApp/phone after you place an order.</li>
        <li><b>Invoice &amp; payment.</b> We send an invoice that includes packing and freight charges. Payment is made against the invoice. Goods are dispatched after payment is verified.</li>
        <li><b>Dispatch.</b> Pan-India by transport or courier, or pickup from our shop. Transit time depends on the carrier.</li>
        <li><b>Damage &amp; shortage.</b> Please check the goods on delivery and tell us as soon as possible with photos/video so we can help.</li>
        <li><b>Cancellation.</b> A pending order can be cancelled from your order page. Once an order is confirmed or dispatched, please contact us.</li>
        <li><b>Shop timings.</b> {s.hours}.</li>
      </ol>
      <p className="muted small">Please have these terms reviewed by the business owner before publishing.</p>
    </div>
  );
}

export function Privacy() {
  useMeta('Privacy policy');
  return (
    <div className="container section narrow prose">
      <h1>Privacy policy</h1>
      <p>We collect only what is needed to take and deliver your order: name, phone, address, GSTIN (optional) and, if you create an account, your email.</p>
      <ul>
        <li>We use your details to confirm and deliver orders, send invoices and reply to your messages.</li>
        <li>We share your delivery details with the transport or courier company only to deliver your order.</li>
        <li>We do not sell your data.</li>
        <li>Your cart is stored in your own browser. You can ask us to delete your account or order details at any time by contacting us.</li>
      </ul>
      <p className="muted small">Please have this policy reviewed by the business owner before publishing.</p>
    </div>
  );
}
