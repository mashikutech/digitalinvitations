import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, MapPin, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import Layout from '../layout/Layout';
import { usePermissions } from '../../context/PermissionContext';
import { hasPermission } from '../../utils/Permission';
import api from '../../utils/api';

const filters = ['All events', 'Upcoming', 'Not Dealt', 'Completed', 'Cancelled'];
const badges = {
  Upcoming: 'bg-blue-50 text-blue-700',
  Completed: 'bg-teal-50 text-teal-800',
  Cancelled: 'bg-rose-50 text-rose-700',
  'Not Dealt': 'bg-amber-50 text-amber-800',
  Inactive: 'bg-slate-100 text-slate-600',
};
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric',
});

function getStatus(event, today) {
  if (event.cancelled) return 'Cancelled';
  if (event.completed) return 'Completed';
  if (!event.active) return 'Inactive';
  return event.eventDate && new Date(event.eventDate + 'T00:00:00') >= today
    ? 'Upcoming' : 'Not Dealt';
}

export default function EventManager() {
  const navigate = useNavigate();
  const { permissions } = usePermissions();
  const canAdd = hasPermission(permissions, 'event_add');
  const canView = hasPermission(permissions, 'event_view');
  const canEdit = hasPermission(permissions, 'event_edit');
  const canDelete = hasPermission(permissions, 'event_delete');
  const [events, setEvents] = useState(null);
  const [filter, setFilter] = useState('All events');
  const [search, setSearch] = useState('');
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    document.title = 'All Events - eCards';
    const controller = new AbortController();
    api.get('/api/getallevents', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      signal: controller.signal,
    }).then(({ data }) => setEvents(data.events)).catch(err => {
      if (controller.signal.aborted) return;
      if (err.response?.status === 403) navigate('/403', { replace: true });
      else setError(true);
    });
    return () => controller.abort();
  }, [navigate, retry]);

  async function deleteEvent({ id, eventName }) {
    if (!window.confirm(`Are you sure you want to delete “${eventName}”?`)) return;
    try {
      const response = await api.delete(`/api/events/delete/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setEvents(current => current.filter(event => event.id !== id));
      toast.success(response.data.message || 'Event deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete the event.');
    }
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const query = search.trim().toLowerCase();
  const matches = (events || [])
    .filter(event => [event.eventName, event.location].some(value =>
      String(value || '').toLowerCase().includes(query)))
    .map(event => ({ ...event, status: getStatus(event, today) }));
  const visible = matches.filter(event => filter === 'All events' || event.status === filter);

  return (
    <Layout>
      <div className="mx-auto max-w-7xl py-3 text-slate-900 sm:py-6">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Events</h1>
            <p className="mt-1 text-sm text-slate-600">Manage invitations and track guest arrivals.</p>
          </div>
          {canAdd && (
            <Link to="/events/create" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
              <Plus size={17} /> Create event
            </Link>
          )}
        </header>

        <section aria-label="Event list" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-4 sm:px-6">
            <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
              {filters.map(label => (
                <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}
                  className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 aria-pressed:bg-blue-600 aria-pressed:text-white">
                  {label}
                  {events && <span className="tabular-nums">{label === 'All events' ? matches.length : matches.filter(event => event.status === label).length}</span>}
                </button>
              ))}
            </div>
            <label className="relative w-full sm:max-w-xs">
              <Search size={16} aria-hidden="true" className="absolute left-3 top-3 text-slate-400" />
              <input type="search" placeholder="Search events or venues" aria-label="Search events or venues"
                value={search} onChange={e => setSearch(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
          </div>
          {error ? (
            <div role="alert" className="py-14 text-center text-sm text-slate-600">
              Could not load events.
              <button onClick={() => { setError(false); setRetry(value => value + 1); }} className="ml-2 font-medium text-blue-700 hover:underline">Retry</button>
            </div>
          ) : !events ? (
            <p role="status" className="py-14 text-center text-sm text-slate-500">Loading events…</p>
          ) : !visible.length ? (
            <div className="px-4 py-14 text-center text-sm text-slate-600">
              <CalendarDays className="mx-auto mb-3 text-slate-400" size={30} />
              {events.length ? 'No events match these filters.' : 'No events yet.'}
              {(query || filter !== 'All events') && (
                <button className="mx-auto mt-2 block font-medium text-blue-700 hover:underline"
                  onClick={() => { setFilter('All events'); setSearch(''); }}>Clear filters</button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {visible.map(event => {
                const { id, eventName, eventDate, location, status, totalGuests, scannedGuestsCount } = event;
                const editable = status === 'Upcoming' || status === 'Inactive';
                return (
                  <li key={id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-4 px-4 py-5 hover:bg-slate-50 sm:px-6 lg:grid-cols-[minmax(0,1fr)_7rem_10rem_9rem] lg:gap-x-5">
                    <div className="min-w-0">
                      <h2 className="font-semibold [overflow-wrap:anywhere]">
                        {canView ? <Link className="hover:text-blue-700 hover:underline" to={`/viewevents/${id}`}>{eventName}</Link> : eventName}
                      </h2>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={15} />{eventDate ? dateFormat.format(new Date(eventDate + 'T00:00:00')) : 'Date unavailable'}
                        </span>
                        {event.integrationOrder && <Link className="rounded bg-emerald-50 px-2 text-xs font-semibold leading-5 text-emerald-800" to={`/orders/${event.integrationOrder.id}`}>eMichango ↗</Link>}
                        {event.packagename && <span>{event.packagename}</span>}
                        {location && <span className="flex items-center gap-1.5 [overflow-wrap:anywhere]"><MapPin size={15} className="shrink-0" />{location}</span>}
                      </div>
                    </div>
                    <span className={`justify-self-end whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium lg:justify-self-start ${badges[status]}`}>{status}</span>
                    <div className="text-sm tabular-nums text-slate-700">
                      <div className="flex items-center gap-1.5"><Users size={15} />{totalGuests || 0} guests</div>
                      {event.packageSnapshot?.attendance && <p className="mt-1 text-xs text-slate-500">{scannedGuestsCount || 0} checked in</p>}
                    </div>
                    <div className="flex items-center justify-end gap-1">
                      {canView && <Link to={`/viewevents/${id}`} aria-label={`View ${eventName}`} className="rounded-lg px-2 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">View</Link>}
                      {canEdit && editable && (
                        <Link to={`/editevents/${id}/edit`} aria-label={`Edit ${eventName}`} title="Edit event" className="rounded-lg p-2 text-slate-600 hover:bg-slate-200">
                          <Pencil size={16} />
                        </Link>
                      )}
                      {canDelete && !event.integrationOrder && (
                        <button onClick={() => deleteEvent(event)} aria-label={`Delete ${eventName}`} title="Delete event" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Layout>
  );
}
