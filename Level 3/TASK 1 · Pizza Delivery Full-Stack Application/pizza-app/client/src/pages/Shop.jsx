import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, inr, usePoll } from '../api.js';
import { useApp } from '../state.jsx';

const STEPS = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export function Tracker({ status }) {
  const at = STEPS.indexOf(status);
  return (
    <ol className="track" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, i) => <li key={s} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>{s}</li>)}
    </ol>
  );
}

export function Dashboard() {
  const { user, addToCart } = useApp();
  const [pizzas, setPizzas] = useState(null); const [menuError, setMenuError] = useState('');
  const [orders, setOrders] = useState([]); const [added, setAdded] = useState('');
  useEffect(() => {
    api('/pizzas').then(setPizzas).catch((error) => setMenuError(error.message));
  }, []);
  usePoll(() => api('/orders/mine').then(setOrders), 5000); // status changes appear within 5 seconds

  const add = (p) => { addToCart({ key: 'p-' + p.id, pizzaId: p.id, name: p.name, summary: p.summary, price: p.price }); setAdded(p.name); };
  const active = orders.filter((o) => o.status !== 'Sent to Delivery');
  const past = orders.filter((o) => o.status === 'Sent to Delivery');

  return (
    <main className="wide">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Good food, no fuss</p>
          <h1>Hi {user.name.split(' ')[0]}, dinner is looking delicious.</h1>
          <p>Hand-stretched dough, fresh toppings, and a little fire. Your next favourite is just a few clicks away.</p>
          <div className="hero-actions">
            <a className="btn" href="#menu">Explore the menu</a>
            <Link className="btn ghost" to="/build">Make it yours</Link>
          </div>
          <p className="hero-note"><span className="fresh-dot" /> Made fresh when you order</p>
        </div>
        <div className="hero-art" aria-hidden="true"><span>🍕</span><small>Fresh from the oven</small></div>
      </section>
      {orders.length > 0 && (
        <section aria-labelledby="orders-h">
          <div className="section-heading"><div><p className="eyebrow">The latest</p><h2 id="orders-h">Your orders</h2></div></div>
          {[...active, ...past].map((o) => (
            <article className="order" key={o._id}>
              <div className="row"><strong>{inr(o.total)}</strong><span className="muted">{new Date(o.createdAt).toLocaleString()}</span></div>
              <p className="muted">{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
              <Tracker status={o.status} />
            </article>
          ))}
        </section>
      )}
      <section id="menu" className="menu-section" aria-labelledby="menu-heading">
        <div className="section-heading">
          <div><p className="eyebrow">Made for your kind of hungry</p><h2 id="menu-heading">Straight from the oven</h2></div>
          <Link className="text-link" to="/build">Build your own <span aria-hidden="true">→</span></Link>
        </div>
        {menuError && <p className="notice err" role="alert">We couldn't load the menu. {menuError}</p>}
        <div className="grid">
        {pizzas === null && !menuError && <p className="notice" role="status">Warming up the oven and loading the menu…</p>}
        {pizzas?.length === 0 && <p className="notice">There are no pizzas on the menu just yet. Please check back soon.</p>}
        {pizzas?.map((p) => (
          <article className="pizza" key={p.id}>
            <div className="pizza-art" aria-hidden="true"><span>🍕</span></div>
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <p className="muted">{p.summary}</p>
            <div className="row"><strong>{inr(p.price)}</strong>
              <button className="btn small" disabled={!p.available} onClick={() => add(p)}>{p.available ? 'Add to order' : 'Sold out'}</button>
            </div>
          </article>
        ))}
        <article className="pizza build">
          <div className="pizza-art build-art" aria-hidden="true"><span>✨</span></div>
          <h3>Build your own</h3>
          <p>Choose the base, sauce, cheese and vegetables yourself.</p>
          <Link className="btn small" to="/build">Start building</Link>
        </article>
        </div>
      </section>
      <p className="toast" role="status">{added && <>Added {added}. <Link to="/summary">Review your order</Link></>}</p>
    </main>
  );
}

const STEP_CFG = [
  { key: 'base', title: 'Choose your base' }, { key: 'sauce', title: 'Choose your sauce' },
  { key: 'cheese', title: 'Choose your cheese' }, { key: 'veg', title: 'Choose your vegetables', multi: true },
];

export function Builder() {
  const { addToCart } = useApp(); const nav = useNavigate();
  const [all, setAll] = useState(null); const [ingredientsError, setIngredientsError] = useState('');
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState({ base: '', sauce: '', cheese: '', veg: [] });
  useEffect(() => {
    api('/ingredients').then(setAll).catch((error) => setIngredientsError(error.message));
  }, []);

  const cfg = STEP_CFG[step];
  const options = (all || []).filter((i) => i.category === cfg.key);
  const chosen = [sel.base, sel.sauce, sel.cheese, ...sel.veg].map((id) => all?.find((i) => i.id === id)).filter(Boolean);
  const price = chosen.reduce((s, i) => s + i.price, 0);
  const pick = (id) => setSel((s) => cfg.multi ? { ...s, veg: s.veg.includes(id) ? s.veg.filter((x) => x !== id) : [...s.veg, id] } : { ...s, [cfg.key]: id });
  const isOn = (id) => (cfg.multi ? sel.veg.includes(id) : sel[cfg.key] === id);
  const canNext = all !== null && !ingredientsError && (cfg.multi || sel[cfg.key]);
  const canFinish = all !== null && !ingredientsError && Boolean(sel.base && sel.sauce && sel.cheese);

  const finish = () => {
    addToCart({
      key: ['c', sel.base, sel.sauce, sel.cheese, ...[...sel.veg].sort()].join('-'),
      custom: { base: sel.base, sauce: sel.sauce, cheese: sel.cheese, veggies: sel.veg },
      name: 'Custom pizza', summary: chosen.map((i) => i.name).join(', '), price,
    });
    nav('/summary');
  };

  return (
    <main className="wide">
      <div className="builder-heading">
        <div><p className="eyebrow">A pizza, your way</p><h1>{cfg.title}{cfg.multi && <span className="muted"> (pick any number)</span>}</h1></div>
        <p className="step-count" aria-live="polite">Step <strong>{step + 1}</strong> of {STEP_CFG.length}</p>
      </div>
      <div className="step-progress" aria-hidden="true"><span style={{ width: `${((step + 1) / STEP_CFG.length) * 100}%` }} /></div>
      {ingredientsError && <p className="notice err" role="alert">We couldn't load the ingredients. {ingredientsError}</p>}
      {all === null && !ingredientsError && <p className="notice" role="status">Loading fresh ingredients…</p>}
      {all !== null && !ingredientsError && options.length === 0 && <p className="notice">No ingredients are available in this category right now.</p>}
      <div className="grid opts" role={cfg.multi ? 'group' : 'radiogroup'} aria-label={cfg.title}>
        {options.map((o) => (
          <button key={o.id} type="button" className={'opt' + (isOn(o.id) ? ' on' : '')} disabled={!o.inStock}
            aria-pressed={isOn(o.id)} onClick={() => pick(o.id)}>
            <strong>{o.name}</strong>
            <span>{o.inStock ? (o.price ? '+' + inr(o.price) : 'Included') : 'Sold out'}</span>
          </button>
        ))}
      </div>
      <div className="bar">
        <span><span className="muted">{chosen.length ? chosen.map((i) => i.name).join(' · ') : 'Nothing chosen yet'}</span><strong>{inr(price)}</strong></span>
        <div>
          {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>Back</button>}
          {step < STEP_CFG.length - 1
            ? <button className="btn" disabled={!canNext} onClick={() => setStep(step + 1)}>Next</button>
            : <button className="btn" disabled={!canFinish} onClick={finish}>Add to order</button>}
        </div>
      </div>
    </main>
  );
}

const loadRazorpay = () => new Promise((ok, no) => {
  if (window.Razorpay) return ok();
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = ok; s.onerror = () => no(new Error('Could not load Razorpay. Check your connection'));
  document.body.appendChild(s);
});

export function Summary() {
  const { user, cart, setCart, setQty } = useApp(); const nav = useNavigate();
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const pay = async () => {
    setErr(''); setBusy(true);
    try {
      await loadRazorpay();
      const o = await api('/orders/checkout', { method: 'POST', body: { items: cart.map(({ pizzaId, custom, qty }) => ({ pizzaId, custom, qty })) } });
      const rz = new window.Razorpay({
        key: o.keyId, amount: o.amount, currency: o.currency, order_id: o.razorpayOrderId,
        name: 'Ember & Crust', description: 'Pizza order',
        prefill: { name: user.name, email: user.email }, theme: { color: '#C8381F' },
        handler: async (r) => {
          try { await api('/orders/verify', { method: 'POST', body: r }); setCart([]); nav('/'); }
          catch (x) { setErr(x.message); setBusy(false); }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', (e) => { setErr(e.error?.description || 'Payment failed'); setBusy(false); });
      rz.open();
    } catch (x) { setErr(x.message); setBusy(false); }
  };

  if (!cart.length) return <main className="narrow"><h1>Your order is empty</h1><p><Link to="/">Pick a pizza</Link> or <Link to="/build">build your own</Link>.</p></main>;
  return (
    <main className="narrow">
      <h1>Order summary</h1>
      {cart.map((i) => (
        <article className="line" key={i.key}>
          <div><strong>{i.name}</strong><p className="muted">{i.summary}</p></div>
          <div className="qty">
            <button aria-label={`Fewer ${i.name}`} onClick={() => setQty(i.key, i.qty - 1)}>−</button>
            <span>{i.qty}</span>
            <button aria-label={`More ${i.name}`} onClick={() => setQty(i.key, i.qty + 1)}>+</button>
          </div>
          <strong>{inr(i.price * i.qty)}</strong>
        </article>
      ))}
      <div className="row total"><span>Total</span><strong>{inr(total)}</strong></div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy} onClick={pay}>{busy ? 'Opening payment…' : `Pay ${inr(total)}`}</button>
      <p className="hint">Test mode: choose “Success” in the Razorpay window to confirm the order.</p>
    </main>
  );
}
