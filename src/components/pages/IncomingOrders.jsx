import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, ImagePlus, Inbox, RefreshCw, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import Layout from '../layout/Layout';
import { usePermissions } from '../../context/PermissionContext';
import { hasPermission } from '../../utils/Permission';
import api from '../../utils/api';

const base = '/api/fulfillment';
const primary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50';
const secondary = 'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm';
const states = {
  RECEIVED: ['New', 'bg-blue-50 text-blue-800'],
  DESIGNING: ['Designing', 'bg-violet-50 text-violet-800'],
  DESIGN_READY: ['Preview ready', 'bg-cyan-50 text-cyan-900'],
  AWAITING_APPROVAL: ['Awaiting approval', 'bg-amber-50 text-amber-900'],
  CHANGES_REQUESTED: ['Changes requested', 'bg-rose-50 text-rose-800'],
  SENT: ['Sent', 'bg-indigo-50 text-indigo-800'],
  COMPLETED: ['Completed', 'bg-slate-100 text-slate-800'],
  CANCELLED: ['Cancelled', 'bg-rose-50 text-rose-800'],
  APPROVED: ['Approved', 'bg-emerald-50 text-emerald-800'],
};
const money = value => 'TZS ' + value.toLocaleString('en-US');
const date = value => value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

function Status({ status }) {
  const [label, color] = states[status] || [status, 'bg-slate-100 text-slate-700'];
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{label}</span>;
}

export function Queue({ rows, refresh }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const visible = rows.filter(o => (!filter || o.status === filter) &&
    [o.sourceOrderId, o.event.eventCode, o.event.eventName, o.organizer.name, o.organizer.phone]
      .some(value => value?.toLowerCase().includes(query.trim().toLowerCase())));
  const current = Math.max(0, Math.min(page, Math.ceil(visible.length / 20) - 1));
  return <>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight">Incoming orders</h1>
        <p className="mt-1 text-sm text-slate-600">Paid eMichango orders, newest first</p></div>
      <button className={secondary} onClick={refresh}><RefreshCw size={16} />Refresh</button>
    </header>
    <section className={panel}>
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
        <label className="flex min-w-0 flex-1 basis-60 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2">
          <Search size={17} className="text-slate-400" />
          <input type="search" aria-label="Search orders" placeholder="Event, organizer, phone or order ID" className="w-full min-w-0 text-sm outline-none"
            value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} />
        </label>
        <select aria-label="Filter by order status" className={secondary} value={filter} onChange={e => { setFilter(e.target.value); setPage(0); }}>
          <option value="">All stages ({rows.length})</option>
          {Object.entries(states).map(([key, [label]]) => <option key={key} value={key}>{label} ({rows.filter(o => o.status === key).length})</option>)}
        </select>
      </div>
      {!visible.length && <div className="p-12 text-center text-slate-500"><Inbox className="mx-auto mb-3" />
        {rows.length ? 'No orders match these filters.' : 'Paid orders will appear here when eMichango submits them.'}</div>}
      <ul className="divide-y divide-slate-100">
        {visible.slice(current * 20, current * 20 + 20).map(o => <li key={o.id}>
          <Link to={'/orders/' + o.id} className="grid items-center gap-3 p-5 hover:bg-blue-50/50 md:grid-cols-[minmax(0,2fr)_1fr_1fr_10rem_auto]">
            <div className="min-w-0"><p className="break-words font-semibold">{o.event.eventName}</p>
              <p className="mt-1 text-xs text-slate-500">#{o.sourceOrderId.slice(0, 8)} · {date(o.event.eventDate)} · {o.event.eventCode}</p></div>
            <div className="text-sm break-words">{o.organizer.name}<p className="text-xs text-slate-500">{o.organizer.phone}</p></div>
            <div className="text-sm font-medium">{money(o.amount)}<p className="text-xs font-normal text-slate-500">{o.packageName} · {o.totalCards} cards</p></div>
            <div><Status status={o.status} /></div><ChevronRight size={18} className="hidden text-slate-400 md:block" />
          </Link>
        </li>)}
      </ul>
      {visible.length > 20 && <div className="flex items-center justify-between border-t border-slate-200 p-4 text-sm">
        <button disabled={!current} className={secondary} onClick={() => setPage(current - 1)}>Previous</button>
        {current + 1} / {Math.ceil(visible.length / 20)}
        <button disabled={(current + 1) * 20 >= visible.length} className={secondary} onClick={() => setPage(current + 1)}>Next</button>
      </div>}
    </section>
  </>;
}

function Preview({ path, designs, onReady }) {
  const [version, setVersion] = useState(designs[0].version);
  const [url, setUrl] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    api.get(path + '/designs/' + version, { responseType: 'blob', signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(data);
        setUrl(objectUrl);
      }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [path, version]);
  return <div className="space-y-3">
    <div className="flex flex-wrap justify-between gap-2">
      <select aria-label="Preview version" className={secondary} value={version} onChange={e => {
        onReady(false); setUrl(''); setError(false); setVersion(Number(e.target.value));
      }}>
        {designs.map((d, i) => <option key={d.version} value={d.version}>Version {d.version}{i === 0 ? ' · Latest' : ''} · {date(d.createdAt)}</option>)}
      </select>
      {url && <a className={secondary} href={url} download={'preview-v' + version + (designs.find(d => d.version === version)?.mime === 'image/png' ? '.png' : '.jpg')}>Download</a>}
    </div>
    {error ? <p role="alert">Could not load preview.</p> : url ?
      <img onLoad={() => onReady(version === designs[0].version)} onError={() => setError(true)} className="max-h-[28rem] w-full rounded-lg bg-slate-100 object-contain" src={url} alt={'Invitation preview version ' + version} />
      : <p role="status">Loading preview…</p>}
  </div>;
}

export function OrderDetails({ order, refresh, canEdit }) {
  const { event, organizer, designPreferences, designs, status } = order;
  const { permissions } = usePermissions();
  const { stats } = order;
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showLatest, setShowLatest] = useState(false);
  const path = base + '/' + order.id;
  const version = designs[0]?.version ?? 0;
  async function update(action) {
    if (busy) return;
    setBusy(true);
    try {
      let body = { version };
      if (action === 'designs') {
        if (!file || !['image/jpeg', 'image/png'].includes(file.type) || file.size > 3 * 1024 * 1024) {
          toast.error('Select a JPEG or PNG up to 3 MB.');
          return;
        }
        const localUrl = URL.createObjectURL(file);
        try {
          const image = new Image();
          image.src = localUrl;
          await image.decode();
        } catch {
          toast.error('The selected image could not be opened.');
          return;
        } finally { URL.revokeObjectURL(localUrl); }
        body = new FormData();
        body.append('preview', file);
        body.append('version', String(version));
      }
      await api.post(path + '/' + action, body);
      toast.success(action === 'request-approval' ? 'Preview submitted for customer approval.' : 'Order updated.');
      window.dispatchEvent(new Event('fulfillment-change'));
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update this order. Refresh and try again.');
      if (err.response?.status === 409) refresh();
    } finally { setBusy(false); }
  }
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link to="/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700"><ArrowLeft size={16} />Incoming orders</Link>
      <button className={secondary} onClick={refresh} disabled={busy}><RefreshCw size={16} />Refresh</button>
    </div>
    <div className="flex flex-wrap items-center gap-3"><h1 className="break-words text-2xl font-bold">{event.eventName}</h1><Status status={status} /></div>
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.15fr]">
      <div className="min-w-0 space-y-5">
        <section className={panel + ' space-y-4 p-5'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">Event details</h2>
            <Link to={'/viewevents/' + event.id} className={secondary}>Event & guests <ArrowUpRight size={16} /></Link>
          </div>
          <dl className="space-y-3 text-sm">
            {[
              ['Organizer', organizer.name], ['Phone', organizer.phone], ['Event code', event.eventCode],
              ['Venue', event.location], ['Starts', date(event.eventDate) + ' · ' + event.eventTime + ' EAT'],
              ['Ends', date(event.eventEndDate) + ' · ' + event.eventEndTime + ' EAT'],
              ['Package', order.packageName + ' · ' + money(order.package.price) + ' per card'],
              ['Guest list', order.totalCards + ' cards · ' + event.totalGuests + ' guests'],
              ['eMichango order', order.sourceOrderId],
            ].map(([key, value]) => <div key={key} className="grid grid-cols-[7rem_1fr] gap-3">
              <dt className="text-slate-500">{key}</dt><dd className="break-words [overflow-wrap:anywhere]">{value}</dd>
            </div>)}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 font-semibold text-emerald-800">
            <span className="inline-flex items-center gap-1 text-sm"><Check size={16} />Paid {date(order.paidAt)}</span>{money(order.amount)}
          </div>
        </section>
        <section className={panel + ' space-y-3 p-5 text-sm'}>
          <h2 className="text-base font-semibold">Design instructions</h2>
          {designs.filter(d => d.revisionNote).map(d => <div key={d.version} className="rounded-xl bg-amber-50 p-3 text-amber-950">
            <p className="font-semibold">Customer feedback · Version {d.version} · {date(d.revisionAt)}</p>
            <p className="mt-1 whitespace-pre-wrap break-words">{d.revisionNote}</p>
          </div>)}
          <p className="break-words"><span className="text-slate-500">Colours · </span>{designPreferences?.colors?.join(', ') || 'No preference'}</p>
          <p className="whitespace-pre-wrap break-words">{designPreferences?.instructions || 'No additional instructions.'}</p>
          {event.description && <p className="whitespace-pre-wrap break-words">{event.description}</p>}
          {event.locationUrl?.startsWith('https://') && <a className="text-blue-700 underline" target="_blank" rel="noreferrer" href={event.locationUrl}>View map</a>}
        </section>
        {stats && <section className={panel + ' space-y-3 p-5 text-sm'}>
          <h2 className="text-base font-semibold">Invitation activity</h2>
          <p>{stats.generated} of {stats.cards} cards generated</p>
          {stats.delivery && <p>{stats.delivery.delivered} delivered · {stats.delivery.pending} pending · {stats.delivery.failed} failed · {stats.delivery.unsent} unsent</p>}
          {stats.rsvp && <p>RSVP · {stats.rsvp.Accepted} accepted · {stats.rsvp.Declined} declined · {stats.rsvp.Pending} pending</p>}
          {stats.arrived != null && <p>{stats.arrived} of {stats.seats} guests checked in</p>}
          <Link className="inline-block font-semibold text-blue-700" to={'/events/reports/' + event.id}>View event reports →</Link>
        </section>}
      </div>
      <section className={panel + ' min-w-0 space-y-4 p-5'}>
        <h2 className="font-semibold">Invitation preview</h2>
        {version ? <Preview key={version} path={path} designs={designs} onReady={setShowLatest} /> :
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">
            <ImagePlus size={32} className="mx-auto mb-3 text-slate-400" />No preview yet. Use the organizer’s instructions to prepare a sample card.
          </div>}
        {!event.active || event.cancelled || event.completed ? <p>This event is closed.</p> :
          !canEdit ? <p className="text-sm text-slate-500">View only. Event editing permission is required to manage designs.</p> :
          <>
            {['RECEIVED', 'CHANGES_REQUESTED'].includes(status) && <button className={primary} disabled={busy} onClick={() => update('start')}>Start designing</button>}
            {['DESIGNING', 'DESIGN_READY'].includes(status) && <>
              <form className="space-y-3 border-t border-slate-200 pt-4" onSubmit={e => { e.preventDefault(); update('designs'); }}>
                <label className="block text-sm font-medium">{version ? 'Upload a new version' : 'Upload sample card'}
                  <input className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:bg-slate-100 file:px-3 file:py-2" type="file"
                    accept="image/png,image/jpeg" disabled={busy} onChange={e => setFile(e.target.files?.[0])} /></label>
                <p className="text-xs text-slate-500">JPEG or PNG, up to 3 MB. Use a sample name without a working check-in code.</p>
                <button className={secondary} disabled={!file || busy}>Upload version {version + 1}</button>
              </form>
              {status === 'DESIGN_READY' && <div className="space-y-3 border-t border-slate-200 pt-4">
                <p className="text-sm text-slate-600">Review the latest preview before submitting. This locks the version for customer review.</p>
                <button className={primary} disabled={!showLatest || busy || !!file} onClick={() => update('request-approval')}>Submit version {version} for approval</button>
              </div>}
            </>}
            {status === 'AWAITING_APPROVAL' && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              Version {version} is awaiting customer review in eMichango. Sending is locked.
            </p>}
            {designs[0]?.approvedAt && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
              Customer approved version {version} on {date(designs[0].approvedAt)}.
            </p>}
            {status === 'APPROVED' && <div className="flex flex-wrap gap-2">
              {hasPermission(permissions, 'invitation_generate') && <Link className={primary} to="/invitations/generate">Generate invitations</Link>}
              {hasPermission(permissions, 'invitation_send') && stats?.generated === order.totalCards &&
                <Link className={secondary} to="/invitations/send">Send invitations</Link>}
            </div>}
          </>}
      </section>
    </div>
  </>;
}

export default function IncomingOrders() {
  const { orderId } = useParams();
  const { permissions, loading } = usePermissions();
  const canView = hasPermission(permissions, 'event_view');
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);
  const refresh = () => setRetry(n => n + 1);
  useEffect(() => {
    if (!canView) return;
    document.title = 'Incoming orders - eCards';
    const controller = new AbortController();
    const path = orderId ? base + '/' + encodeURIComponent(orderId) : base;
    let timer;
    async function load(background = false) {
      try {
        const { data } = await api.get(path, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setResult({ data, orderId, retry });
        if (orderId && background) window.dispatchEvent(new Event('fulfillment-change'));
        // Avoid interrupting an in-progress upload with a background refresh.
        if (orderId && !['AWAITING_APPROVAL', 'APPROVED', 'SENT'].includes(data.status)) return;
      } catch (err) {
        if (controller.signal.aborted) return;
        if (!background || [401, 403, 404].includes(err.response?.status)) {
          setResult({ error: err.response?.status || 500, orderId, retry });
          return;
        }
      }
      timer = setTimeout(() => load(true), 30000);
    }
    load();
    return () => { clearTimeout(timer); controller.abort(); };
  }, [orderId, retry, canView]);
  const current = result?.orderId === orderId && result?.retry === retry ? result : null;
  if ((!loading && !canView) || current?.error === 403) return <Navigate to="/403" replace />;
  return <Layout><div className="mx-auto max-w-6xl space-y-5 py-3 text-slate-900">
    {!current ? <p role="status">Loading orders…</p> : current.error ?
      <div role="alert" className={panel + ' space-y-3 p-6'}><p>{current.error === 404 ? 'Order not found.' : 'Could not load orders.'}</p>
        <button className={secondary} onClick={refresh}>Try again</button></div>
      : orderId ? <OrderDetails order={current.data} refresh={refresh} canEdit={hasPermission(permissions, 'event_edit')} />
        : <Queue rows={current.data.orders} refresh={refresh} />}
  </div></Layout>;
}
