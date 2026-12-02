import { useEffect, useMemo, useState } from 'react';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection, doc, getDoc, onSnapshot, orderBy, query, updateDoc, where,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

const ORDER_STATUSES = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const SERVICE_STATUSES = ['open', 'assigned', 'resolved'];
const COLORS = {
  placed: '#F59E0B', confirmed: '#3B82F6', shipped: '#8B5CF6', delivered: '#10B981', cancelled: '#EF4444',
  open: '#F59E0B', assigned: '#3B82F6', resolved: '#10B981',
  pending: '#F59E0B', approved: '#10B981', rejected: '#EF4444',
};
const rupee = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const when = (ts) => (ts?.seconds ? new Date(ts.seconds * 1000).toLocaleString('en-IN') : 'just now');

function Badge({ v }) {
  const c = COLORS[v] || '#888';
  return <span className="badge" style={{ background: c + '22', color: c }}>{String(v).toUpperCase()}</span>;
}

export default function Admin() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [services, setServices] = useState([]);

  // ---- auth + role check ----
  useEffect(() => onAuthStateChanged(auth, async (u) => {
    setUser(u);
    if (u) {
      const s = await getDoc(doc(db, 'users', u.uid));
      setProfile(s.exists() ? s.data() : null);
    } else setProfile(null);
    setBooting(false);
  }), []);

  const isAdmin = profile?.role === 'admin';

  // ---- live data (only after admin check passes) ----
  useEffect(() => {
    if (!isAdmin) return;
    const u1 = onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
      (s) => setOrders(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(query(collection(db, 'users'), where('role', '==', 'dealer')),
      (s) => setDealers(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const u3 = onSnapshot(collection(db, 'serviceRequests'),
      (s) => setServices(s.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))));
    return () => { u1(); u2(); u3(); };
  }, [isAdmin]);

  const stats = useMemo(() => ({
    orders: orders.length,
    revenue: orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (o.total || 0), 0),
    pendingDealers: dealers.filter((d) => d.dealerStatus === 'pending').length,
    openService: services.filter((r) => r.status === 'open').length,
  }), [orders, dealers, services]);

  if (booting) return <div className="center">Loading…</div>;
  if (!user) return <Login />;
  if (!isAdmin) {
    return (
      <div className="center">
        <div className="card login">
          <h2>Access denied</h2>
          <p className="muted">{user.email} is not an admin. In Firestore set users/{user.uid} → role = "admin", then reload.</p>
          <button onClick={() => signOut(auth)}>Logout</button>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <div className="topbar">
        <div>
          <h1>💧 AquaPure Admin</h1>
          <span className="muted"><span className="live" />Live • {user.email}</span>
        </div>
        <button className="ghost" onClick={() => signOut(auth)}>Logout</button>
      </div>

      <div className="stats">
        <div className="card stat"><span className="muted">Orders</span><b>{stats.orders}</b></div>
        <div className="card stat"><span className="muted">Revenue</span><b>{rupee(stats.revenue)}</b></div>
        <div className="card stat"><span className="muted">Pending dealers</span><b>{stats.pendingDealers}</b></div>
        <div className="card stat"><span className="muted">Open service tickets</span><b>{stats.openService}</b></div>
      </div>

      <div className="tabs">
        {[['orders', 'Orders'], ['dealers', 'Dealers'], ['service', 'Service desk']].map(([k, l]) => (
          <button key={k} className={'tab' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'orders' && <Orders orders={orders} />}
      {tab === 'dealers' && <Dealers dealers={dealers} />}
      {tab === 'service' && <Service services={services} />}
    </div>
  );
}

// ---------------- Login ----------------
function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await signInWithEmailAndPassword(auth, email.trim(), password); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };

  return (
    <div className="center">
      <form className="card login" onSubmit={submit}>
        <h1>💧 AquaPure Admin</h1>
        <p className="muted">Sign in with your admin account</p>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <div className="err">{err}</div>}
        <button disabled={busy} style={{ width: '100%', marginTop: 8 }}>{busy ? 'Signing in…' : 'Login'}</button>
      </form>
    </div>
  );
}

// ---------------- Orders ----------------
function Orders({ orders }) {
  const [msg, setMsg] = useState('');

  const changeStatus = async (o, status) => {
    await updateDoc(doc(db, 'orders', o.id), { status });
    setMsg('');
    try {
      const token = await auth.currentUser.getIdToken();
      const r = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          uid: o.userId,
          title: 'Order update',
          body: `Your order #${o.id.slice(0, 6).toUpperCase()} is now ${status.toUpperCase()}.`,
        }),
      });
      const j = await r.json();
      if (j.ok) setMsg(`Notified → push: ${j.result.push}, email: ${j.result.email}, sms: ${j.result.sms}`);
    } catch (e) { /* notification is best-effort; status is already saved */ }
  };

  return (
    <div className="card">
      <h2>Orders <span className="muted">(updates live)</span></h2>
      {msg && <p className="muted">{msg}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan="6" className="muted">No orders yet.</td></tr>}
            {orders.map((o) => (
              <tr key={o.id}>
                <td><b>#{o.id.slice(0, 6).toUpperCase()}</b><br /><span className="muted">{when(o.createdAt)}</span><br /><Badge v={o.role || 'customer'} /></td>
                <td>{o.customerName}<br /><span className="muted">{o.phone}</span><br /><span className="muted">{o.address?.line}</span></td>
                <td>{(o.items || []).map((i) => <div key={i.productId}>{i.name} × {i.qty}</div>)}</td>
                <td><b>{rupee(o.total)}</b></td>
                <td><span className="muted">{o.paymentId}</span></td>
                <td>
                  <Badge v={o.status} />
                  <select value={o.status} onChange={(e) => changeStatus(o, e.target.value)}>
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- Dealers ----------------
function Dealers({ dealers }) {
  const set = (id, dealerStatus) => updateDoc(doc(db, 'users', id), { dealerStatus });
  return (
    <div className="card">
      <h2>Dealer applications</h2>
      <div className="scroll">
        <table>
          <thead><tr><th>Name</th><th>Business</th><th>Contact</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {dealers.length === 0 && <tr><td colSpan="5" className="muted">No dealers yet.</td></tr>}
            {dealers.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td>
                <td>{d.businessName || '—'}</td>
                <td>{d.email}<br /><span className="muted">{d.phone}</span></td>
                <td><Badge v={d.dealerStatus || 'pending'} /></td>
                <td>
                  <div className="row">
                    <button className="ok" disabled={d.dealerStatus === 'approved'} onClick={() => set(d.id, 'approved')}>Approve</button>
                    <button className="danger" disabled={d.dealerStatus === 'rejected'} onClick={() => set(d.id, 'rejected')}>Reject</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------- Service desk ----------------
function Service({ services }) {
  const [notes, setNotes] = useState({});
  const update = (r, patch) => updateDoc(doc(db, 'serviceRequests', r.id), patch);

  return (
    <div className="card">
      <h2>Service desk</h2>
      <div className="scroll">
        <table>
          <thead><tr><th>Request</th><th>Customer</th><th>Details</th><th>Status</th><th>Technician note</th></tr></thead>
          <tbody>
            {services.length === 0 && <tr><td colSpan="5" className="muted">No service requests yet.</td></tr>}
            {services.map((r) => (
              <tr key={r.id}>
                <td><b>{r.issueType}</b><br /><span className="muted">{when(r.createdAt)}</span></td>
                <td>{r.customerName}<br /><span className="muted">{r.phone}</span></td>
                <td>{r.productName}<br /><span className="muted">Date: {r.preferredDate}</span><br /><span className="muted">{r.address}</span><br /><span className="muted">{r.notes}</span></td>
                <td>
                  <Badge v={r.status} />
                  <select value={r.status} onChange={(e) => update(r, { status: e.target.value })}>
                    {SERVICE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  <input
                    placeholder="e.g. Technician Ravi, 4-6 PM"
                    value={notes[r.id] ?? r.technicianNote ?? ''}
                    onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                  />
                  <button className="ghost" onClick={() => update(r, { technicianNote: notes[r.id] ?? '' })}>Save note</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
