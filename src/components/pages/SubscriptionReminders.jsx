import { Fragment, useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, RefreshCw, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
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

  useEffect(() => {
    document.title = 'Subscription SMS reminders - eCards';
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api.get('/api/admin/subscription-reminders', { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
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
          <button className={control + ' flex items-center gap-2'} disabled={loading} onClick={() => setRevision(value => value + 1)}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </header>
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
                    <tr>{['Owner', 'Mobile number', 'Reminder', 'Submitted', 'Delivery status', 'Details'].map(label =>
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
                            <button className="flex items-center gap-1 py-1 text-blue-700" aria-expanded={expanded === row.id}
                              onClick={() => setExpanded(expanded === row.id ? null : row.id)}>
                              {expanded === row.id ? 'Hide' : 'View'} <ChevronDown size={15} className={expanded === row.id ? 'rotate-180' : ''} />
                            </button>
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
