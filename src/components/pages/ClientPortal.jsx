import { useEffect, useState } from 'react';
import axios from 'axios';
import { RefreshCw, LockKeyhole, Download, MapPin, CalendarDays } from 'lucide-react';
import api from '../../utils/api';
import logo from '../../assets/mashikutech logo.png';

// Separate transport so client requests never carry an administrator's bearer token.
const client = axios.create({ baseURL: api.defaults.baseURL + '/api/client-portal', timeout: 15000 });
const headers = session => ({ Authorization: 'Bearer ' + session });
const button = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50';
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm';
const labels = {
  unsent: ['Not sent','Haijatumwa'], pending: ['Pending','Inasubiri'], delivered: ['Delivered','Imefika'],
  failed: ['Failed','Imeshindikana'], read: ['Read','Imesomwa'], accepted: ['Submitted','Imetumwa'],
  Accepted: ['Accepted','Amekubali'], Declined: ['Declined','Amekataa'], Pending: ['Awaiting reply','Hajajibu'],
  single: ['Single','Mmoja'], double: ['Double','Wawili'], whatsapp: ['WhatsApp','WhatsApp'], sms: ['SMS','SMS'],
  'Not Called': ['Not called','Hajapigiwa'], Reachable: ['Reached','Amepatikana'], 'Not Reachable': ['Unreachable','Hajapatikana'],
  manual: ['Manual','Kwa mkono'], automatic: ['Automatic','Kiotomatiki'], scheduled: ['Scheduled','Imepangwa'],
  processing: ['Processing','Inaendelea'], sent: ['Sent','Imetumwa'], timeout: ['Timed out','Muda umeisha'],
  undeliverable: ['Undeliverable','Haijafika'],
};
const eat = { timeZone: 'Africa/Dar_es_Salaam' };
const total = (rows, key) => rows.reduce((n,g) => n + g[key], 0);
function Badge({ value, label }) {
  const tone = ['delivered','read','Accepted'].includes(value) ? 'bg-emerald-50 text-emerald-800' :
    ['failed','Declined'].includes(value) ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-700';
  return <span className={'inline-block rounded-full px-2.5 py-1 text-xs font-medium ' + tone}>{label(value)}</span>;
}

export default function ClientPortal() {
  const [sw, setSw] = useState(false);
  const [session, setSession] = useState('');
  const [data, setData] = useState(null);
  const [updated, setUpdated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, refresh] = useState(0);
  const t = (en, kisw) => sw ? kisw : en;
  const locale = sw ? 'sw-TZ' : 'en-GB';
  const token = window.location.hash.slice(1);
  const valid = /^[0-9a-f]{64}$/.test(token);
  useEffect(() => {
    document.title = 'Client portal · Mashikutech eCards';
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex,nofollow'; document.head.append(meta);
    const reset = () => window.location.reload();
    window.addEventListener('hashchange', reset);
    return () => { meta.remove(); window.removeEventListener('hashchange', reset); };
  }, []);
  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    let timer;
    async function load() {
      setBusy(true);
      try {
        const response = await client.get('/report', { headers: headers(session), signal: controller.signal });
        if (controller.signal.aborted) return;
        setData(response.data); setUpdated(new Date()); setError('');
      } catch (e) {
        if (controller.signal.aborted) return;
        if (e.response?.status === 401) { setSession(''); setData(null); setError('expired'); return; }
        setError('network');
      } finally { if (!controller.signal.aborted) setBusy(false); }
      timer = setTimeout(load, 20000);
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [session, revision]);

  async function unlock(e) {
    e.preventDefault();
    const pin = e.currentTarget.elements.namedItem("pin").value;
    e.currentTarget.reset();
    setBusy(true); setError('');
    try {
      const result = await client.post('/unlock', { token, pin });
      setSession(result.data.session);
    } catch (err) {
      setError(err.response?.status === 429 ? 'locked' : err.response?.status === 401 ? 'invalid' : 'network');
    } finally { setBusy(false); }
  }
  const errors = {
    locked: t('Too many attempts. Try again in 15 minutes.', 'Umejaribu mara nyingi. Jaribu tena baada ya dakika 15.'),
    invalid: t('Check your PIN or ask the organizer for a new link.', 'Angalia PIN yako au omba kiungo kipya kwa mwandaaji.'),
    expired: t('Access ended. Enter your PIN again or contact the organizer.', 'Muda umeisha. Weka PIN tena au wasiliana na mwandaaji.'),
    network: t('Could not refresh. Check your connection and retry.', 'Taarifa hazijasasishwa. Angalia mtandao wako na ujaribu tena.'),
  };
  return <main lang={sw ? 'sw' : 'en'} className="min-h-screen bg-[#f6f7f5] text-slate-900" style={{'--accent': data?.accent || '#047857'}}>
    <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-8">
      <header className="flex flex-wrap items-center gap-3 py-6">
        <img src={logo} className="size-10 rounded-xl bg-white object-contain" alt=""/>
        <strong className="mr-auto break-words">{data?.brand || 'Mashikutech eCards'}</strong>
        <button className={button} onClick={() => setSw(!sw)}>{sw ? 'English' : 'Kiswahili'}</button>
        {session && <button className={button} onClick={() => { setSession(''); setData(null); setBusy(false); setError(''); }}><LockKeyhole size={15}/>{t('Lock','Funga')}</button>}
      </header>
      {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-4 text-rose-800">{errors[error]}</p>}
      {!session ? <form onSubmit={unlock} className={panel + ' mx-auto my-[10vh] max-w-md text-center sm:p-10'}>
        <LockKeyhole className="mx-auto mb-5 rounded-2xl bg-emerald-50 p-4 text-emerald-800" size={60}/>
        <h1 className="font-serif text-3xl">{t('Your event updates','Taarifa za tukio lako')}</h1>
        {valid ? <>
          <label className="mt-4 block text-sm text-slate-600">{t('Enter the six-digit PIN from your organizer.','Weka PIN ya tarakimu sita kutoka kwa mwandaaji.')}
            <input required type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} name="pin" autoComplete="off"
              className="my-5 w-full rounded-xl border border-slate-300 p-3 text-center text-2xl tracking-[.45em]"/>
          </label>
          <button disabled={busy} className="w-full rounded-xl bg-emerald-800 p-3 font-semibold text-white disabled:opacity-50">{t('View event','Tazama tukio')}</button>
        </> : <p className="mt-4">{errors.invalid}</p>}
      </form> : <>
        <div className="mb-4 flex flex-wrap items-center justify-end gap-3 text-sm text-slate-600">
          {updated && data && <span>{t('Updated','Imesasishwa')} {updated.toLocaleTimeString(locale, eat)} EAT · {t('Every 20 seconds','Kila sekunde 20')}</span>}
          <button className={button} disabled={busy} onClick={() => refresh(v => v+1)}><RefreshCw size={15} className={busy ? 'animate-spin' : ''}/>{t('Refresh','Sasisha')}</button>
        </div>
        {data && <Dashboard data={data} sw={sw} t={t} locale={locale} session={session}/>}
      </>}
      <footer className="py-8 text-center text-xs text-slate-500">{t('Powered by','Huduma ya')} Mashikutech eCards</footer>
    </div>
  </main>;
}

function Dashboard({ data, sw, t, locale, session }) {
  const { guests, caps, rounds } = data;
  const [tab, setTab] = useState('overview');
  const [downloadError, setDownloadError] = useState(false);
  const label = key => labels[key]?.[Number(sw)] || key || '—';
  const seats = total(guests, 'seats');
  const arrived = caps.attendance ? total(guests, 'arrived') : 0;
  const count = status => guests.filter(g => g.status === status).length;
  const delivered = count('delivered') + count('read');
  const percent = guests.length ? Math.round(delivered * 100 / guests.length) : 0;
  const replies = ['Accepted','Declined','Pending'].map(v => guests.filter(g => g.rsvp === v));
  const tabs = { overview: t('Overview','Muhtasari'), guests: t('Guests','Wageni'),
    ...(caps.reminders && { reminders: t('Reminders','Vikumbusho') }),
    ...(caps.attendance && { attendance: t('Attendance','Mahudhurio') }) };
  async function download(format) {
    setDownloadError(false);
    try {
      const result = await client.get('/report', { params: { format }, headers: headers(session), responseType: 'blob', timeout: 60000 });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(result.data); a.download = 'event-report.' + format; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch { setDownloadError(true); }
  }
  const attendance = <div className={panel}>
    <h2 className="font-semibold">{tabs.attendance}</h2>
    <p className="my-4 font-serif text-4xl">{arrived} / {seats}</p>
    <progress className="w-full accent-[var(--accent)]" value={arrived} max={seats || 1}/>
    <p className="mt-2 text-sm">{seats-arrived} {t('yet to arrive','bado hawajafika')}</p>
  </div>;
  return <>
    <section className="rounded-3xl border-t-4 border-[var(--accent)] bg-slate-900 px-6 py-9 text-white sm:p-10">
      <h1 className="break-words font-serif text-4xl sm:text-5xl">{data.name}</h1>
      <div className="mt-5 flex flex-wrap gap-5 text-sm text-slate-200">
        <span className="flex items-center gap-2"><CalendarDays size={17}/>{new Date(data.date+'T12:00:00+03:00').toLocaleDateString(locale,{...eat,dateStyle:'long'})} · {data.time?.slice(0,5)} EAT</span>
        {data.location && <span className="flex items-center gap-2"><MapPin size={17}/>{data.location}</span>}
      </div>
    </section>
    <nav className="my-5 flex flex-wrap gap-2">{Object.entries(tabs).map(([key,title]) =>
      <button key={key} aria-pressed={tab===key} className={button+' aria-pressed:bg-slate-900 aria-pressed:text-white'} onClick={() => setTab(key)}>{title}</button>)}</nav>
    {(!tabs[tab] || tab==='overview') && <div className="grid gap-4 md:grid-cols-2">
      <div className={panel}>
        <h2 className="font-semibold">{t('Invitations','Mialiko')}</h2>
        <p className="my-4 font-serif text-4xl">{guests.length} <span className="font-sans text-sm text-slate-500">· {seats} {t('invited seats','nafasi')}</span></p>
        {caps.delivery && <>
          <p className="text-sm">{delivered} {t('delivered, including read','zimefika, pamoja na zilizosomwa')} · {percent}%</p>
          <progress className="my-2 w-full accent-[var(--accent)]" value={percent} max="100"/>
          <div className="flex flex-wrap gap-3 text-sm">{['failed','pending','unsent'].map(k => <span key={k}>{label(k)} {count(k)}</span>)}</div>
        </>}
      </div>
      {caps.rsvp && <div className={panel}>
        <h2 className="font-semibold">{t('RSVP responses','Majibu ya mwaliko')}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <div aria-hidden className="grid size-28 place-items-center rounded-full" style={{background:
            'conic-gradient(var(--accent) 0 '+replies[0].length*100/(guests.length||1)+'%, #e87979 0 '+(replies[0].length+replies[1].length)*100/(guests.length||1)+'%, #e2e8f0 0)'}}>
            <div className="grid size-20 place-items-center rounded-full bg-white text-xl font-semibold">{guests.length}</div>
          </div>
          <div className="space-y-2 text-sm">{['Accepted','Declined','Pending'].map((v,i) => <p key={v}><Badge value={v} label={label}/> {replies[i].length}</p>)}</div>
        </div>
        <p className="mt-4 text-sm">{t('Expected guests from accepted cards','Wageni wanaotarajiwa kwa kadi zilizokubaliwa')} · {total(replies[0],'seats')}</p>
      </div>}
      {caps.attendance && attendance}
      {(caps.pdf || caps.excel) && <div className={panel}><h2 className="mb-4 font-semibold">{t('Event report','Ripoti ya tukio')}</h2>
        <div className="flex gap-2">{[caps.pdf && 'pdf',caps.excel && 'xlsx'].filter(Boolean).map(f => <button className={button} key={f} onClick={() => download(f)}><Download size={16}/>{f==='pdf'?'PDF':'Excel'}</button>)}</div>
        {downloadError && <p role="alert">{t('Download failed','Imeshindikana kupakua')}</p>}
      </div>}
    </div>}
    {tab==='attendance' && caps.attendance && attendance}
    {(tab==='guests' || (tab==='attendance' && caps.attendance)) && <GuestList key={tab} {...{guests,caps,t,label}} attendance={tab==='attendance'}/>}
    {tab==='reminders' && caps.reminders && <div className="space-y-4">
      {!rounds.length && <p>{t('No reminders yet.','Bado hakuna vikumbusho.')}</p>}
      {rounds.map((r,i) => <details className={panel} key={i}>
        <summary className="cursor-pointer">{label(r.source)} · {new Date(r.date).toLocaleString(locale,eat)} EAT · {label(r.status)}
          {r.summary && <span className="mt-2 block text-sm">{label('delivered')} {r.summary.deliveredReminders} · {label('failed')} {r.summary.failedReminders} · {label('pending')} {r.summary.pendingReminders}</span>}
        </summary>
        {r.recipients.map((g,j) => <div key={j} className="mt-3 border-t border-slate-100 pt-3 text-sm">{g.name} <Badge value={g.status} label={label}/>
          {g.attempts.map((a,k) => <p className="text-slate-600" key={k}>{label(a.channel)} · {label(a.status)} · {new Date(a.sentAt).toLocaleString(locale,eat)} EAT</p>)}</div>)}
      </details>)}
    </div>}
  </>;
}

function GuestList({ guests, caps, t, label, attendance }) {
  const [filters, setFilters] = useState({});
  const [limit, setLimit] = useState(50);
  const fields = { card: t('Card','Kadi'),
    ...(attendance ? { check: t('Attendance','Mahudhurio') } : {
      ...(caps.delivery && { channel: t('Channel','Njia'), status: t('Delivery','Uwasilishaji') }),
      ...(caps.rsvp && { rsvp: 'RSVP' }), ...(caps.calls && { call: t('Call','Simu') }),
      ...(caps.thanks && { thanks: t('Thank you','Shukrani') }),
    }) };
  const rows = guests.map(g => ({ ...g, card: g.seats===2?'double':'single',
    check: g.arrived + '/' + g.seats }));
  const visible = rows.filter(g => g.name.toLowerCase().includes((filters.name || '').toLowerCase().trim()) &&
    Object.keys(fields).every(k => !filters[k] || g[k]===filters[k]));
  const update = k => e => { setFilters({ ...filters, [k]: e.target.value }); setLimit(50); };
  return <section className={panel + ' mt-4'}>
    <div className="mb-4 flex flex-wrap gap-2">
      <input type="search" className={button+' min-w-0 flex-1'} placeholder={t('Search guests','Tafuta mgeni')} onChange={update('name')}/>
      {Object.entries(fields).map(([k,title]) => <select className={button+' max-w-full'} aria-label={title} key={k} onChange={update(k)}>
        <option value="">{title} · {t('All','Wote')}</option>
        {[...new Set(rows.map(g => g[k]).filter(Boolean))].map(v => <option value={v} key={v}>{label(v)}</option>)}
      </select>)}
    </div>
    <p className="mb-3 text-sm text-slate-500">{visible.length} / {guests.length} {t('invitations','mialiko')}</p>
    <div className="overflow-auto"><table className="block w-full text-left text-sm md:table">
      <thead className="hidden bg-slate-50 md:table-header-group"><tr><th className="p-3">{t('Guest','Mgeni')}</th>
        {Object.values(fields).map(v => <th key={v} className="p-3">{v}</th>)}</tr></thead>
      <tbody className="block md:table-row-group">{visible.slice(0,limit).map((g,i) => <tr key={i} className="block border-t border-slate-200 py-3 md:table-row">
        <td className="block py-2 font-semibold md:table-cell md:p-3">{g.name}<span className="block font-normal text-slate-500">{g.phone}</span></td>
        {Object.entries(fields).map(([k,title]) => <td key={k} className="flex items-center justify-between py-1 md:table-cell md:p-3">
          <span className="text-slate-500 md:hidden">{title}</span>
          {['status','rsvp','thanks'].includes(k) ? <Badge label={label} value={g[k]}/> : label(g[k])}
        </td>)}
      </tr>)}</tbody>
    </table></div>
    {visible.length>limit && <button className={button} onClick={() => setLimit(limit+50)}>{t('Show more','Onyesha zaidi')}</button>}
  </section>;
}
