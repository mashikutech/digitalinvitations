import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CreditCard, LoaderCircle, MessageSquareText, RefreshCw } from 'lucide-react';
import Layout from '../layout/Layout';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../utils/api';

const money = amount => 'TZS ' + Number(amount).toLocaleString('en-US');
const date = value => value ? new Date(value).toLocaleString('en-GB', {
  timeZone: 'Africa/Dar_es_Salaam', dateStyle: 'medium', timeStyle: 'short',
}) : '—';
const panel = 'overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm';
const button = 'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50';
const secondary = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const input = 'min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-blue-600';
const cell = 'whitespace-nowrap px-4 py-3 text-left';
const wrapper = 'mx-auto max-w-6xl space-y-5 py-4 text-slate-900 tabular-nums sm:py-6';

function Status({ value }) {
  const color = ['Active', 'completed'].includes(value) ? 'bg-teal-50 text-teal-800'
    : ['pending', 'Unpaid'].includes(value) ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-700';
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${color}`}>{value}</span>;
}

function History({ payments, admin = false }) {
  return (
    <section className={panel}>
      <h2 className="border-b border-slate-200 p-5 font-semibold">Payment history</h2>
      {!payments.length ? <p className="p-8 text-center text-sm text-slate-500">No payments yet.</p> : (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
              <tr>{[...(admin ? ['Owner'] : []), 'Date (EAT)', 'Mobile number', 'Amount', 'Status', 'Paid through', 'Reference'].map(label =>
                <th key={label} className={cell}>{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map(p => (
                <tr key={p.reference}>
                  {admin && <td className={cell}>{p.Subscription?.User?.email}</td>}
                  <td className={cell}>{date(p.paidAt || p.createdAt)}</td>
                  <td className={cell}>{p.phoneNumber}</td>
                  <td className={cell}>{money(p.amount)}</td>
                  <td className={cell}><Status value={p.status} /></td>
                  <td className={cell}>{date(p.coverageEnd)}</td>
                  <td className={cell}>{p.snippeReference || p.reference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function SubscriptionPage() {
  const { billing, refreshPermissions, isSystemOwner } = usePermissions();
  if (isSystemOwner) return <Navigate to="/admin/subscriptions" replace />;
  return (
    <Layout>
      <div className={wrapper}>
        <h1 className="text-2xl font-semibold tracking-tight">Subscription</h1>
        {billing.canPay ? <Checkout refreshAccess={refreshPermissions} /> : (
          <div className={panel + ' space-y-3 p-6'}>
            <h2 className="font-semibold">Business subscription · {billing.status}</h2>
            <p className="text-sm text-slate-600">Contact your business owner to manage the subscription. Access is shared by the whole team.</p>
            <button className={secondary} onClick={refreshPermissions}>Check access</button>
            {billing.status === 'Active' && <Link className="ml-4 text-blue-700" to="/dashboard">Continue</Link>}
          </div>
        )}
      </div>
    </Layout>
  );
}

function Checkout({ refreshAccess }) {
  const [sub, setSub] = useState(null);
  const [payments, setPayments] = useState([]);
  const { billing } = usePermissions();
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(null);
  const pending = payments.find(p => p.status === 'pending');

  const load = useCallback(async () => {
    try {
      const [current, history] = await Promise.all([
        api.get('/api/subscriptions/current'), api.get('/api/subscriptions/payments'),
      ]);
      setSub(current.data);
      setPayments(history.data.payments);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your subscription.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (sub && (sub.status !== billing.status || sub.endDate !== billing.endDate)) refreshAccess();
  }, [sub, billing, refreshAccess]);

  const check = useCallback(async reference => {
    try {
      const { data } = await api.get('/api/subscriptions/payment/' + reference);
      if (data.status === 'completed') await refreshAccess();
      else if (data.status !== 'pending') {
        await load();
        setError('Payment ' + data.status + '. You can start another payment.');
      }
      else setError('');
    } catch {
      setError('Payment status unavailable. Check again before making another payment.');
    }
  }, [load, refreshAccess]);

  useEffect(() => {
    if (!pending?.snippeReference) return;
    const timer = setInterval(() => {
      if (!document.hidden) check(pending.reference);
    }, 12000);
    return () => clearInterval(timer);
  }, [pending, check]);

  async function pay(e) {
    e.preventDefault();
    if (busy) return;
    if (!pending && !attempt && !/^(0|255)[67]\d{8}$/.test(phone.replace(/[ +()-]/g, ''))) {
      setError('Enter a Tanzanian mobile number starting with 06, 07, +2556 or +2557.');
      return;
    }
    const request = pending ? { reference: pending.reference, phone: pending.phoneNumber }
      : attempt || { reference: crypto.randomUUID(), phone };
    setBusy(true);
    setAttempt(request);
    setError('');
    try {
      const { data } = await api.post('/api/subscriptions/pay', request);
      setAttempt(null);
      if (data.status === 'completed') await refreshAccess();
      else await load();
    } catch (err) {
      if (err.response?.status < 500 || err.response?.status === 502) setAttempt(null);
      await load();
      setError(err.response?.data?.message || 'Request unconfirmed. Retry the same payment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{error} <button className="underline" onClick={load}>Refresh</button></p>}
      {!sub ? !error && <p role="status">Loading subscription…</p> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="space-y-5 rounded-xl bg-slate-900 p-6 text-white">
            <div className="flex items-center justify-between"><h2 className="font-medium">{sub.plan.name} plan</h2><Status value={sub.status} /></div>
            <p className="text-3xl font-semibold">{money(sub.plan.amount)} <span className="text-sm font-normal text-slate-300">/ month</span></p>
            <p className="text-sm text-slate-300">{sub.endDate ? 'Paid through ' + date(sub.endDate) + ' EAT' : 'Prepay for one calendar month of access for your business and staff.'}</p>
            {sub.status === 'Active' && <Link className="inline-block text-sm font-medium text-teal-300" to="/dashboard">Continue to dashboard →</Link>}
          </section>
          <section className={panel + ' space-y-4 p-6'}>
            <h2 className="flex items-center gap-2 font-semibold"><CreditCard size={18} /> Mobile money</h2>
            {sub.status === 'Suspended' ? <p>Contact the system owner to restore access.</p> : pending?.snippeReference ? (
              <div role="status" className="space-y-3 text-sm">
                <p>Awaiting payment of {money(pending.amount)}. Approve the prompt on {pending.phoneNumber}. Enter your PIN only on your phone.</p>
                <button className={secondary} onClick={() => check(pending.reference)}>Check payment</button>
              </div>
            ) : (
              <form onSubmit={pay} className="space-y-3">
                <label className="block text-sm font-medium">Mobile money number
                  <input type="tel" required autoComplete="tel" placeholder="07XXXXXXXX" className={input + ' mt-2 block w-full'}
                    value={pending?.phoneNumber || attempt?.phone || phone} disabled={busy || !!pending || !!attempt}
                    onChange={e => setPhone(e.target.value)} />
                </label>
                <p className="text-sm text-slate-600">{sub.status === 'Active' ? 'Renewal adds one month to your current expiry.' : 'Access starts after payment confirmation.'} No automatic charges.</p>
                <button className={button} disabled={busy || !sub.plan.isActive}>
                  {busy && <LoaderCircle size={16} className="animate-spin" />}
                  {busy ? 'Requesting…' : pending || attempt ? 'Retry payment request' : 'Pay ' + money(sub.plan.amount)}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
      {sub && <History payments={payments} />}
    </>
  );
}

export function BillingAdmin() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  async function load() {
    setBusy(true);
    try {
      const [subscriptions, payments] = await Promise.all([
        api.get('/api/admin/subscriptions'), api.get('/api/admin/payments'),
      ]);
      setData({ ...subscriptions.data, ...payments.data });
      setError('');
    } catch {
      setError('Could not refresh billing data. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function toggle(row) {
    const action = row.isSuspended ? 'Restore' : 'Suspend';
    if (!window.confirm(`${action} subscription access for ${row.User.email} and their staff? The expiry date will stay the same.`)) return;
    setBusy(true);
    try {
      await api.patch('/api/admin/subscriptions/' + row.id, { isSuspended: !row.isSuspended });
      await load();
    } catch {
      setError('Could not change this subscription. Refresh and try again.');
      setBusy(false);
    }
  }

  const rows = data?.subscriptions || [];
  const active = rows.filter(row => row.status === 'Active');
  const days = row => Math.ceil((Date.parse(row.endDate) - Date.now()) / 86400000);
  const visible = rows.filter(row => (filter === 'All' || row.status === filter) &&
    [row.User.firstName, row.User.lastName, row.User.email, row.status]
    .join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Layout>
      <div className={wrapper}>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-2xl font-semibold tracking-tight">Subscriptions</h1>
          <Link to="/admin/subscriptions/reminders" className={secondary + ' flex items-center gap-2'}>
            <MessageSquareText size={16} /> SMS reminders
          </Link>
          <button className={secondary + ' flex items-center gap-2'} onClick={load} disabled={busy}>
            <RefreshCw size={15} className={busy ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        {!data ? busy && <p role="status">Loading billing data…</p> : (
          <>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['This month (EAT)', money(data.month)], ['All payments received', money(data.total)],
                ['Active subscriptions', active.length + ' of ' + rows.length],
                ['Expiring within 7 days', active.filter(row => days(row) <= 7).length],
              ].map(([label, value]) => (
                <div key={label} className={panel + ' p-5'}>
                  <dt className="text-sm text-slate-600">{label}</dt>
                  <dd className="mt-2 text-xl font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by subscription status">
              {['All', 'Active', 'Unpaid', 'Expired', 'Suspended'].map(label => (
                <button key={label} aria-pressed={filter === label}
                  onClick={() => setFilter(label)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm aria-pressed:bg-blue-600 aria-pressed:text-white">
                  {label} {label === 'All' ? rows.length : rows.filter(row => row.status === label).length}
                </button>
              ))}
            </div>
            <section className={panel}>
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <h2 className="font-semibold">Business owners</h2>
                <input type="search" aria-label="Filter subscriptions" className={input} value={query}
                  placeholder="Name, email or status" onChange={e => setQuery(e.target.value)} />
              </div>
              <div className="max-h-96 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
                    <tr>{['Owner', 'Subscription', 'Expiry (EAT)', 'Days left', 'Access'].map(label => <th className={cell} key={label}>{label}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visible.map(row => (
                      <tr key={row.id}>
                        <td className={cell}>{row.User.firstName} {row.User.lastName}<div className="text-xs text-slate-500">{row.User.email}</div></td>
                        <td className={cell}><Status value={row.status} /></td>
                        <td className={cell}>{date(row.endDate)}</td>
                        <td className={cell}>{row.endDate ? Math.max(0, days(row)) : '—'}</td>
                        <td className={cell}><button className={secondary} disabled={busy} onClick={() => toggle(row)}>{row.isSuspended ? 'Restore' : 'Suspend'}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!visible.length && <p className="p-6 text-center text-sm text-slate-500">No matching subscriptions.</p>}
              </div>
            </section>
            <History payments={data.payments} admin />
          </>
        )}
      </div>
    </Layout>
  );
}
