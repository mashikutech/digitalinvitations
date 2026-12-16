import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight, CalendarDays, CalendarCheck, CircleCheck, CircleX,
  RefreshCw, Wallet, ArrowRight,
} from 'lucide-react';
import Layout from '../layout/Layout';
import { usePermissions } from '../../context/PermissionContext';
import { hasPermission } from '../../utils/Permission';
import { clearSession } from '../../utils/session';
import api from '../../utils/api';

const currency = new Intl.NumberFormat('en-TZ', {
  style: 'currency', currency: 'TZS', maximumFractionDigits: 2, minimumFractionDigits: 0,
});
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric',
});

const badges = {
  Upcoming: 'bg-blue-50 text-blue-700',
  Completed: 'bg-teal-50 text-teal-800',
  Cancelled: 'bg-rose-50 text-rose-700',
  'Not dealt': 'bg-amber-50 text-amber-800',
  Inactive: 'bg-slate-100 text-slate-600',
};

function eventStatus(event) {
  if (event.cancelled) return 'Cancelled';
  if (event.completed) return 'Completed';
  if (!event.active) return 'Inactive';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return event.eventDate && new Date(event.eventDate + 'T00:00:00') < today
    ? 'Not dealt' : 'Upcoming';
}

function Overview({ stats }) {
  const metrics = [
    ['Total events', stats.totalEvents, <CalendarDays size={18} aria-hidden="true" />, 'text-blue-700 bg-blue-50'],
    ['Active events', stats.activeEvents, <CalendarCheck size={18} aria-hidden="true" />, 'text-indigo-700 bg-indigo-50'],
    ['Completion rate', stats.completionRate + '%', <CircleCheck size={18} aria-hidden="true" />, 'text-teal-700 bg-teal-50'],
    ['Cancellation rate', stats.cancellationRate + '%', <CircleX size={18} aria-hidden="true" />, 'text-rose-700 bg-rose-50'],
  ];
  const revenue = Number(stats.totalRevenue);
  const pending = Number(stats.pendingPayments);
  const total = revenue + pending;
  const completed = stats.completedEvents;
  const maximum = Math.max(1, completed.week, completed.month, completed.year);

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {metrics.map(([label, value, icon, color]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <dt className="flex flex-wrap-reverse items-center justify-between gap-2 text-sm font-medium text-slate-600">
              {label}
              <span className={`hidden rounded-lg p-2 sm:block ${color}`}>{icon}</span>
            </dt>
            <dd className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="flex flex-col justify-between gap-5 rounded-xl bg-slate-900 p-5 text-white shadow-sm sm:p-6 lg:col-span-3">
          <h2 className="flex items-center gap-2 font-semibold"><Wallet size={19} className="text-teal-300" /> Revenue overview</h2>
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            {[[ 'Total revenue', revenue, 'bg-teal-400' ], [ 'Pending payments', pending, 'bg-amber-300' ]].map(([label, amount, color]) => (
              <div key={label} className="min-w-0">
                <dt className="flex items-center gap-2 text-sm text-slate-300">
                  <span className={`size-2 rounded-full ${color}`} />{label}
                </dt>
                <dd className="mt-1 text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{currency.format(amount)}</dd>
              </div>
            ))}
          </dl>
          <div className={`h-2 overflow-hidden rounded-full ${total ? 'bg-amber-300' : 'bg-slate-700'}`} aria-hidden="true">
            <div className="h-full bg-teal-400" style={{ width: total ? (revenue / total) * 100 + '%' : 0 }} />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
          <h2 className="font-semibold">Completed events</h2>
          <dl className="mt-5 space-y-4">
            {['week', 'month', 'year'].map(period => (
              <div key={period} className="grid grid-cols-[5rem_1fr_auto] items-center gap-3 text-sm">
                <dt className="text-slate-600">This {period}</dt>
                <dd className="col-span-2 flex items-center gap-3 font-semibold">
                  <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: completed[period] / maximum * 100 + '%' }} />
                  </div>
                  <span className="min-w-7 text-right">{completed[period]}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

function RecentEvents({ events }) {
  const { permissions } = usePermissions();
  const canView = hasPermission(permissions, 'event_view');
  const [filter, setFilter] = useState('All');
  const rows = events.map(event => ({ ...event, status: eventStatus(event) }));
  const visible = rows.filter(row => filter === 'All' || row.status === filter);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <h2 className="font-semibold">Recent invitations</h2>
        {canView && (
          <Link to="/events" className="flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline">
            View all events <ArrowRight size={16} />
          </Link>
        )}
      </div>
      {rows.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-6">
          {['All', 'Upcoming', 'Not dealt'].map(label => (
            <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}
              className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 aria-pressed:bg-blue-600 aria-pressed:text-white">
              {label} ({label === 'All' ? rows.length : rows.filter(row => row.status === label).length})
            </button>
          ))}
        </div>
      )}
      {visible.length ? (
        <div className="overflow-x-auto">
          <table aria-label="Recent invitations" className="w-full text-left text-sm">
            <thead className="border-y border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3 sm:px-6">Event</th>
                <th className="hidden px-4 py-3 md:table-cell">Event date</th>
                <th className="px-3 py-3">Status</th>
                <th className="hidden px-6 py-3 text-right sm:table-cell">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map(({ id, eventName, eventDate, status, revenue }) => {
                const date = eventDate ? dateFormat.format(new Date(eventDate + 'T00:00:00')) : 'No date';
                const amount = currency.format(revenue);
                return (
                  <tr key={id} className="hover:bg-slate-50">
                    <td className="px-4 py-4 font-medium [overflow-wrap:anywhere] sm:px-6">
                      {canView ? (
                        <Link to={`/viewevents/${id}`} className="group hover:text-blue-700">
                          {eventName} <ArrowUpRight size={14} className="inline text-slate-400 group-hover:text-blue-700" />
                        </Link>
                      ) : eventName}
                      <div className="mt-1 text-xs font-normal text-slate-500 md:hidden">{date}</div>
                      <div className="mt-1 text-xs sm:hidden">{amount}</div>
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-4 text-slate-600 md:table-cell">{date}</td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${badges[status]}`}>{status}</span>
                    </td>
                    <td className="hidden whitespace-nowrap px-6 py-4 text-right font-medium sm:table-cell">{amount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-t border-slate-100 px-4 py-10 text-center text-sm text-slate-500">
          {rows.length ? 'No recent invitations match this filter.' : 'No recent invitations yet.'}
        </p>
      )}
    </section>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { billing } = usePermissions();
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    document.title = 'Dashboard - eCards';
    const controller = new AbortController();
    const token = localStorage.getItem('token');
    const options = { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal };

    async function load() {
      if (!token) return navigate('/login', { replace: true });
      setLoading(true);
      setError('');
      try {
        const summary = await api.get('/api/dashboard', options);
        if (controller.signal.aborted) return;
        if (summary.data.message === 'Invalid token') {
          clearSession();
          return navigate('/login', { replace: true });
        }
        if (!summary.data.success) throw new Error();
        setStats(summary.data);
        const activity = await api.get('/api/dashboard/recent-activity', options);
        if (!activity.data.success) throw new Error();
        if (!controller.signal.aborted) setEvents(activity.data.data);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err.response?.data?.canAccess === false || err.response?.status === 403) {
          return navigate('/403', { replace: true });
        }
        setError('Could not update the dashboard. Use Refresh to try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [navigate, refresh]);

  return (
    <Layout>
      <div className="mx-auto max-w-7xl space-y-5 py-3 text-slate-900 tabular-nums sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Event overview</h1>
            <p className="mt-1 text-sm text-slate-500">{dateFormat.format(new Date())}</p>
          </div>
          <button disabled={loading} onClick={() => setRefresh(value => value + 1)}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium shadow-sm hover:bg-slate-50 disabled:opacity-60">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        {billing?.canPay && billing.endDate && (
          <Link to="/subscription" className="flex flex-wrap justify-between gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm">
            <span>Subscription ends {new Date(billing.endDate).toLocaleDateString('en-GB', { timeZone: 'Africa/Dar_es_Salaam', dateStyle: 'medium' })}</span>
            <span className="font-medium text-blue-700">Renew subscription →</span>
          </Link>
        )}
        {error && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
        {loading && !stats && <p role="status" className="py-16 text-center text-sm text-slate-500">Loading dashboard…</p>}
        {stats && <Overview stats={stats} />}
        {events && <RecentEvents events={events} />}
      </div>
    </Layout>
  );
}
