import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Check, LoaderCircle, MapPin, Plus, Search, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import Layout from '../layout/Layout';
import api from '../../utils/api';

const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
const fullName = user => [user.firstName, user.lastName].filter(Boolean).join(' ');

function ScannerRoster({ limit, eventId, initialScanners, users, directoryError, retry }) {
  const [scanners, setScanners] = useState(initialScanners);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState(null);
  const assignedIds = new Set(scanners.map(scanner => scanner.tenant_id));
  const assigned = scanners.map(scanner => ({
    user: scanner.tenant || { id: scanner.tenant_id },
    permissionId: scanner.id,
  }));
  const available = users.filter(user => !assignedIds.has(user.id)).map(user => ({ user }));
  const groups = { All: [...assigned, ...available], Assigned: assigned, Available: available };
  const query = search.trim().toLowerCase();
  const visible = groups[filter].filter(({ user }) =>
    [fullName(user), user.email, user.role].some(value => (value || '').toLowerCase().includes(query))
  );

  async function changeAccess(user, permissionId) {
    const name = fullName(user) || user.email || 'this user';
    if (permissionId && !window.confirm(`Remove scanner access for ${name} at this event?`)) return;
    const url = `/api/events/${eventId}/scan-permissions`;
    setPending(user.id);
    try {
      if (permissionId) {
        await api.delete(`${url}/${permissionId}`, auth());
        setScanners(current => current.filter(scanner => scanner.id !== permissionId));
        toast.success('Scanner access removed.');
      } else {
        const { data } = await api.post(url, { tenant_id: user.id }, auth());
        setScanners(current => [...current, { ...data.permission, tenant: user }]);
        toast.success('Scanner added.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update scanner access. Please try again.');
    } finally {
      setPending(null);
    }
  }

  return (
    <section aria-label="Scanner access" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-4 sm:px-6">
        {limit && <span className="text-sm font-medium text-slate-700">{scanners.length} of {limit} scanner accounts assigned</span>}
        <div role="group" aria-label="Filter scanner access" className="flex flex-wrap gap-2">
          {Object.entries(groups).map(([label, rows]) => (
            <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}
              disabled={label === 'Available' && !!directoryError}
              className="rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 aria-pressed:bg-blue-600 aria-pressed:text-white disabled:opacity-50">
              {label} <span className="ml-1 tabular-nums">{label === 'Available' && directoryError ? '—' : rows.length}</span>
            </button>
          ))}
        </div>
        <label className="relative w-full sm:max-w-xs">
          <Search aria-hidden="true" size={16} className="absolute left-3 top-3 text-slate-400" />
          <input type="search" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email or role" aria-label="Search by name, email or role"
            className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </label>
      </div>
      {directoryError && (
        <p role="status" className="bg-amber-50 px-5 py-3 text-sm text-amber-900">
          {directoryError}
          <button disabled={pending !== null} onClick={retry} className="ml-2 font-medium underline">Retry</button>
        </p>
      )}
      {visible.length ? (
        <ul className="divide-y divide-slate-100">
          {visible.map(({ user, permissionId }) => {
            const name = fullName(user) || user.email || 'Unknown user';
            const initials = [user.firstName?.[0], user.lastName?.[0]].join('').toUpperCase();
            const busy = pending === user.id;
            return (
              <li key={user.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-4 hover:bg-slate-50 sm:px-6 md:grid-cols-[1fr_8rem_7rem]">
                <div className="flex min-w-0 items-center gap-3">
                  <span aria-hidden="true" className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600 sm:flex">
                    {initials || <Users size={16} />}
                  </span>
                  <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold">{name}</span>
                      {user.role && <span className="text-xs capitalize text-slate-500">{user.role}</span>}
                    </div>
                    {user.email && user.email !== name && <p className="mt-0.5 text-slate-500">{user.email}</p>}
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 justify-self-start rounded-full px-2.5 py-1 text-xs font-medium ${permissionId ? 'bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-600'}`}>
                  {permissionId && <Check size={13} />} {permissionId ? 'Assigned' : 'Available'}
                </span>
                <button disabled={pending !== null || (!permissionId && scanners.length >= limit)} onClick={() => changeAccess(user, permissionId)}
                  aria-label={permissionId ? `Remove scanner access for ${name}` : `Add ${name} as a scanner`}
                  className={`col-start-2 row-span-2 row-start-1 inline-flex min-h-9 items-center justify-center gap-1.5 justify-self-end rounded-lg border bg-white px-3 text-sm font-medium disabled:opacity-50 md:col-start-3 md:row-span-1 ${permissionId
                    ? 'border-slate-200 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
                    : 'border-blue-200 text-blue-700 hover:bg-blue-50'}`}>
                  {busy ? <LoaderCircle size={15} className="animate-spin" /> : !permissionId && <Plus size={15} />}
                  {permissionId ? 'Remove' : 'Add scanner'}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="px-5 py-14 text-center text-sm text-slate-600">
          <Users className="mx-auto mb-3 text-slate-400" />
          {query ? 'No matching users.' : filter === 'Available' ? 'No more users available to assign.' : 'No scanners assigned yet.'}
          {(query || filter !== 'All') && (
            <button onClick={() => { setFilter('All'); setSearch(''); }} className="mx-auto mt-2 block font-medium text-blue-700 hover:underline">
              Show all users
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default function ScanPermissions() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const options = { ...auth(), signal: controller.signal };
    async function load() {
      setData(null);
      setError('');
      try {
        const { data: { event } } = await api.get(`/api/events/eventdetails/${id}`, options);
        if (!event) return setError('Event not found.');
        if (controller.signal.aborted) return;
        document.title = `Manage scanners - ${event.eventName}`;
        const [permissions, directory] = await Promise.all([
          api.get(`/api/events/${id}/scan-permissions`, options),
          api.get('/api/myusers', options).catch(err => ({
            error: err.response?.status === 403
              ? 'You need permission to view users before you can add scanners.'
              : 'The user directory could not be loaded. Only assigned scanners are shown.',
          })),
        ]);
        if (!controller.signal.aborted) {
          setData({ event, scanners: permissions.data.scanners, users: directory.data?.users || [], directoryError: directory.error });
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load scanner permissions.');
      }
    }
    load();
    return () => controller.abort();
  }, [id, attempt]);

  const event = data?.event;
  const date = event?.eventDate && new Date(event.eventDate + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <Layout>
      <div className="mx-auto max-w-6xl py-3 text-slate-900 sm:py-6">
        <Link to={`/viewevents/${id}`} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700">
          <ArrowLeft size={17} /> Back to event
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Manage scanners</h1>
        <p className="mt-1 mb-5 text-sm text-slate-600">Assigned users can scan invitations and check guests in at this event.</p>
        {error ? (
          <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
            {error} <button onClick={retry} className="ml-2 font-medium underline">Retry</button>
          </p>
        ) : !event ? (
          <p role="status" className="py-12 text-center text-sm text-slate-500">Loading scanners…</p>
        ) : (
          <>
            <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-semibold [overflow-wrap:anywhere]">{event.eventName}</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  {event.cancelled ? 'Cancelled' : event.completed ? 'Completed' : event.active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                {(date || event.eventTime) && <span className="flex items-center gap-2"><CalendarDays size={15} />{[date, event.eventTime].filter(Boolean).join(' · ')}</span>}
                {event.location && <span className="flex items-center gap-2"><MapPin size={15} />{event.location}</span>}
              </div>
            </div>
            <ScannerRoster limit={data.event.packageSnapshot?.scanners} key={id} eventId={id} initialScanners={data.scanners} users={data.users} directoryError={data.directoryError} retry={retry} />
          </>
        )}
      </div>
    </Layout>
  );
}
