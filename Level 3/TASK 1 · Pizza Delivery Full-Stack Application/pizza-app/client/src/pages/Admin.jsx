import { useEffect, useState } from 'react';
import { api, usePoll } from '../api.js';
import { Tracker } from './Shop.jsx';

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];
const GROUPS = [['base', 'Pizza bases'], ['sauce', 'Sauces'], ['cheese', 'Cheeses'], ['veg', 'Vegetables']];

function Row({ item, reload }) {
  const [qty, setQty] = useState(item.qty); const [th, setTh] = useState(item.threshold);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { setQty(item.qty); setTh(item.threshold); }, [item.qty, item.threshold]);
  const dirty = Number(qty) !== item.qty || Number(th) !== item.threshold;
  const save = async () => {
    setBusy(true); setErr('');
    try { await api(`/admin/inventory/${item._id}`, { method: 'PATCH', body: { qty: Number(qty), threshold: Number(th) } }); await reload(); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const low = item.qty < item.threshold;
  return (
    <tr className={low ? 'low' : ''}>
      <td>{item.name}{low && <span className="flag">Low stock</span>}</td>
      <td><input type="number" min="0" aria-label={`${item.name} in stock`} value={qty} onChange={(e) => setQty(e.target.value)} /></td>
      <td><input type="number" min="0" aria-label={`${item.name} alert threshold`} value={th} onChange={(e) => setTh(e.target.value)} /></td>
      <td><button className="btn small" disabled={!dirty || busy} onClick={save}>Save</button>{err && <span className="err"> {err}</span>}</td>
    </tr>
  );
}

function Inventory() {
  const [items, setItems] = useState([]); const [note, setNote] = useState('');
  const reload = () => api('/admin/inventory').then(setItems);
  useEffect(() => { reload(); }, []);
  const check = async () => { const r = await api('/admin/low-stock-check', { method: 'POST' }); setNote(r.alerted ? `Alert email sent for ${r.alerted} item(s).` : 'Nothing is below its threshold.'); };
  return (
    <>
      <div className="row"><p className="muted">Stock drops automatically with each paid order. A scheduled job emails you when an item falls below its threshold.</p>
        <span><button className="btn ghost small" onClick={reload}>Refresh</button> <button className="btn ghost small" onClick={check}>Run stock check now</button></span></div>
      {note && <p className="ok" role="status">{note}</p>}
      {GROUPS.map(([cat, title]) => (
        <section key={cat}>
          <h2>{title}</h2>
          <table>
            <thead><tr><th>Item</th><th>In stock</th><th>Alert below</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>{items.filter((i) => i.category === cat).map((i) => <Row key={i._id} item={i} reload={reload} />)}</tbody>
          </table>
        </section>
      ))}
    </>
  );
}

function Orders() {
  const [orders, setOrders] = useState([]); const [err, setErr] = useState('');
  const load = () => api('/admin/orders').then(setOrders);
  usePoll(load, 5000);
  const setStatus = async (id, status) => { setErr(''); try { await api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status } }); await load(); } catch (x) { setErr(x.message); } };
  if (!orders.length) return <p>No paid orders yet. New orders appear here on their own.</p>;
  return (
    <>
      {err && <p className="err" role="alert">{err}</p>}
      {orders.map((o) => (
        <article className="order" key={o._id}>
          <div className="row">
            <strong>{o.user?.name} <span className="muted">{o.user?.email}</span></strong>
            <span className="muted">{new Date(o.createdAt).toLocaleString()}</span>
          </div>
          <ul>{o.items.map((i, n) => <li key={n}>{i.qty} × {i.name} <span className="muted">({i.summary})</span></li>)}</ul>
          <div className="row">
            <Tracker status={o.status} />
            <label className="inline">Status
              <select value={o.status} onChange={(e) => setStatus(o._id, e.target.value)}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          </div>
        </article>
      ))}
    </>
  );
}

export function Admin() {
  const [tab, setTab] = useState('orders');
  return (
    <main className="wide">
      <div role="tablist" className="tabs">
        <button role="tab" aria-selected={tab === 'orders'} onClick={() => setTab('orders')}>Orders</button>
        <button role="tab" aria-selected={tab === 'inventory'} onClick={() => setTab('inventory')}>Inventory</button>
      </div>
      {tab === 'orders' ? <Orders /> : <Inventory />}
    </main>
  );
}
