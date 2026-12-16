import { Fragment, useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, RefreshCw, Search, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import Layout from '../layout/Layout';
import api from '../../utils/api';

const labels = {
  submitted: 'Submitted', pending: 'Pending', delivered: 'Delivered', undelivered: 'Undelivered',
  rejected: 'Rejected', unknown: 'Unknown', unavailable: 'Report unavailable', sending: 'Sending', skipped: 'Skipped',
};
const colors = {
  delivered: 'bg-teal-50 text-teal-800',
  rejected: 'bg-rose-50 text-rose-700',
  undelivered: 'bg-rose-50 text-rose-700',
  submitted: 'bg-blue-50 text-blue-700',
  pending: 'bg-amber-50 text-amber-800',
};
const date = value => value ? new Date(value).toLocaleString('en-GB', {
  timeZone: 'Africa/Dar_es_Salaam', dateStyle: 'medium', timeStyle: 'short',
}) : '—';
const control = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-blue-600 disabled:opacity-50';
const pageSize = 15;

export default function SubscriptionReminders() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [days, setDays] = useState('');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(null);

  const [resending, setResending] = useState(null);

  const [batch, setBatch] = useState(null);
  const [token, setToken] = useState('');
  const busy = !!resending || batch?.running;
  const batchUrl = '/api/admin/subscription-reminders/batch';
  const eligible = rows.filter(row => row.canResend);

  async function submitRetry(row) {
    const { data } = await api.post(`/api/admin/subscription-reminders/${row.id}/resend`, { attempts: row.attempts });
    return data.status;
  }

  async function resendAll() {
    const total = eligible.length;
    if (busy || !total || !window.confirm(
      `Resend all ${total} eligible failed SMS reminders across all pages, including those hidden by filters? Each SMS uses credit. Once queued, sending continues if you close this page.`
    )) return;

    setResending('bulk');
    try {
      const { data } = await api.post(batchUrl, { token });
      setBatch(data.batch);
      toast.success('Batch queued. You can close this page.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not confirm the batch. Check its status before retrying.');
      setRevision(value => value + 1);
    } finally {
      setResending(null);
    }
  }

  useEffect(() => {
    if (!batch?.running) return;
    const controller = new AbortController();
    let timer;
    async function poll() {
      try {
        const { data } = await api.get(batchUrl, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setBatch(data.batch);
        if (!data.batch?.running) {
          setRevision(value => value + 1);
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
      }
      timer = setTimeout(poll, 3000);
    }
    timer = setTimeout(poll, 3000);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [batch?.running]);

  async function resend(row) {
    if (resending || !window.confirm(`Resend the subscription reminder to ${row.name} at ${row.resendTo}? This uses SMS credit.`)) return;
    setResending(row.id);
    try {
      const result = await submitRetry(row);
      if (result === 'submitted') toast.success('SMS submitted to Beem. Delivery confirmation is pending.');
      else if (result === 'rejected') toast.error('Beem rejected the SMS request.');
      else toast.warning('Submission is unconfirmed. Check Beem before sending again.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not confirm the resend. Check the latest status.');
    } finally {
      setResending(null);
      setRevision(value => value + 1);
    }
  }

  useEffect(() => {
    document.title = 'Subscription SMS reminders - eCards';
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api.get('/api/admin/subscription-reminders', { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setBatch(data.batch);
        setToken(data.token);
        setRows(data.reminders.map(row => {
          const user = row.Subscription?.User;
          return {
            ...row, name: [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Unknown owner',
            email: user?.email, state: row.deliveryStatus || row.status,
          };
        }));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Could not refresh reminder history. Please try again.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const query = search.trim().toLowerCase();
  const matches = rows.filter(row =>
    (!status || row.state === status) && (!days || String(row.daysBefore) === days) &&
    [row.name, row.email, row.destination, row.providerId].some(value => String(value || '').toLowerCase().includes(query))
  );
  const current = Math.min(page, Math.max(1, Math.ceil(matches.length / pageSize)));
  const start = (current - 1) * pageSize;
  const visible = matches.slice(start, start + pageSize);

  return (
    <Layout>
      <div className="mx-auto max-w-7xl space-y-5 py-4 text-slate-900 sm:py-6">
        <Link to="/admin/subscriptions" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-blue-700">
          <ArrowLeft size={16} /> Subscriptions
        </Link>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Subscription SMS reminders</h1>
            <p className="mt-1 text-sm text-slate-600">Delivery checks begin five minutes after submission. All times are in EAT.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={control + ' flex items-center gap-2'} disabled={loading || !!resending} onClick={() => setRevision(value => value + 1)}>
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button type="button" onClick={resendAll} disabled={loading || !!error || busy || !token || !eligible.length}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50">
              {busy && (batch?.running || resending === 'bulk') ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />}
              <span aria-live="polite">{busy && (batch?.running || resending === 'bulk') ? (batch?.running ? `Sending ${batch.done}/${batch.total}` : 'Queuing…') : `Resend all failed (${eligible.length})`}</span>
            </button>
          </div>
        </header>
        {batch && (
          <div role="status" className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-950">
            <strong>{batch.running ? `Sending in background · ${batch.done} of ${batch.total} processed` : 'Last batch complete'}</strong>
            <p>{batch.submitted} submitted · {batch.rejected} rejected · {batch.skipped} skipped · {batch.unconfirmed} unconfirmed</p>
            {batch.running && <p>You can close this page. Sending will continue.</p>}
          </div>
        )}
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap gap-3 border-b border-slate-200 p-4" onChange={() => setPage(1)}>
            <label className="relative mr-auto w-full sm:max-w-sm">
              <Search size={16} className="absolute left-3 top-3 text-slate-400" />
              <input type="search" className={control + ' w-full pl-9'} placeholder="Owner, email, phone or request ID"
                aria-label="Search reminders" value={search} onChange={e => setSearch(e.target.value)} />
            </label>
            <select className={control} aria-label="Reminder timing" value={days} onChange={e => setDays(e.target.value)}>
              <option value="">Both reminders</option>
              <option value="7">7 days before</option><option value="1">1 day before</option>
            </select>
            <select className={control} aria-label="Delivery status" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </div>
          {loading && !rows.length ? <p role="status" className="p-10 text-center text-sm">Loading reminders…</p>
            : !visible.length ? <p className="p-10 text-center text-sm text-slate-500">{rows.length ? 'No matching reminders.' : error ? 'History unavailable.' : 'No reminders recorded yet.'}</p>
            : (
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm" aria-label="Subscription reminder history">
                  <thead className="bg-slate-50 text-xs text-slate-600">
                    <tr>{['Owner', 'Mobile number', 'Reminder', 'Submitted', 'Delivery status', 'Actions'].map(label =>
                      <th key={label} scope="col" className="px-4 py-3">{label}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visible.map(row => (
                      <Fragment key={row.id}>
                        <tr className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium">{row.name}<div className="text-xs font-normal text-slate-500">{row.email}</div></td>
                          <td className="px-4 py-3">{row.destination || 'Not recorded'}</td>
                          <td className="px-4 py-3">{row.daysBefore === 7 ? '7 days before' : '1 day before'}</td>
                          <td className="px-4 py-3">{date(row.submittedAt)}</td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${colors[row.state] || 'bg-slate-100 text-slate-700'}`}>{labels[row.state] || 'Unknown'}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                            <button className="flex items-center gap-1 py-1 text-blue-700" aria-expanded={expanded === row.id}
                              onClick={() => setExpanded(expanded === row.id ? null : row.id)}>
                              {expanded === row.id ? 'Hide' : 'View'} <ChevronDown size={15} className={expanded === row.id ? 'rotate-180' : ''} />
                            </button>
                            {row.canResend && (
                              <button type="button" disabled={busy || loading} onClick={() => resend(row)}
                                aria-label={`Resend reminder to ${row.name}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-blue-50 disabled:opacity-50">
                                {resending === row.id ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                                {resending === row.id ? 'Sending…' : 'Resend'}
                              </button>
                            )}
                            </div>
                          </td>
                        </tr>
                        {expanded === row.id && (
                          <tr><td colSpan={6} className="space-y-3 whitespace-normal bg-slate-50 p-5">
                            <p className="max-w-2xl">{row.message || 'Message text was not recorded.'}</p>
                            <dl className="flex flex-wrap gap-x-8 gap-y-3 text-xs">
                              {[['Expiry', date(row.expiresAt)], ['Recorded', date(row.createdAt)], ['Beem request ID', row.providerId || '—'],
                                ['Attempts', row.attempts], ['Last delivery check', date(row.checkedAt)]].map(([label, value]) => (
                                <div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>
                              ))}
                            </dl>
                            {row.status === 'submitted' && (!row.destination || !row.providerId) &&
                              <p className="text-xs text-slate-600">Delivery cannot be verified without the original number and Beem request ID.</p>}
                          </td></tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          {matches.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
              <span>{start + 1}–{start + visible.length} of {matches.length}</span>
              <div className="flex gap-2">
                <button className={control} disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
                <button className={control} disabled={start + pageSize >= matches.length} onClick={() => setPage(current + 1)}>Next</button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
