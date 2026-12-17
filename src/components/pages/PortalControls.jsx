import { useEffect, useState } from 'react';
import { Link2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../utils/api';

const statuses = {
  sending: 'Sending', submitted: 'Submitted', pending: 'Pending', delivered: 'Delivered',
  undelivered: 'Failed delivery', rejected: 'Rejected', unavailable: 'Delivery unconfirmed', unknown: 'Submission unconfirmed',
};
const button = 'rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-50';
export default function PortalControls({ id }) {
  const [portal, setPortal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState('');
  const [revision, refresh] = useState(0);
  const tracking = portal?.sms?.some(item => item.tracking);
  const token = portal?.token;
  useEffect(() => {
    if (!token || busy || !tracking) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post('/api/events/' + id + '/client-portal', { action: 'info' }, { signal: controller.signal });
        if (!controller.signal.aborted && data.token === token) setPortal(data);
      } catch { /* Keep the last known receipt during connection failures. */ }
      finally { if (!controller.signal.aborted) refresh(n => n + 1); }
    }, 30000);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [id, token, busy, tracking, revision]);

  async function sendSms(e, retry) {
    e.preventDefault();
    const form = e.currentTarget;
    const phone = retry?.destination || form.elements.namedItem('phone').value.trim().replace(/[ +()-]/g, '').replace(/^0/, '255');
    if (!/^255[67]\d{8}$/.test(phone)) return toast.error('Enter a valid Tanzanian mobile number.');
    const currentPin = pin || form.elements.namedItem('savedPin').value;
    if (!window.confirm(`Send the private portal link and PIN together to +${phone}? Anyone with this SMS can view guest information. SMS charges may apply.`)) return;
    setBusy(true);
    try {
      const { data } = await api.post('/api/events/' + id + '/client-portal/sms', {
        phone, pin: currentPin, token: portal.token, retryId: retry?.id,
      });
      form.reset();
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not confirm SMS submission. Check with the client before retrying.');
    } finally { await run('info'); }
  }
  async function run(action, extra = {}) {
    if (portal?.exists && ['generate','revoke'].includes(action) &&
      !window.confirm('The current link and all open client sessions will stop working. Continue?')) return;
    setBusy(true);
    try {
      const { data } = await api.post('/api/events/' + id + '/client-portal', { action, ...extra });
      if (data.token !== portal?.token) setPin('');
      setPortal(data);
      if (action === 'generate' || action === 'revoke') setPin(data.pin || '');
      if (action === 'brand') toast.success('Portal branding updated');
    } catch (error) { toast.error(error.response?.data?.message || 'Could not manage client access'); }
    finally { setBusy(false); }
  }
  const url = portal?.token ? window.location.origin + '/track#' + portal.token : '';
  return <div className="mb-5 text-sm text-slate-800">
    {!portal ? <button type="button" className={button} disabled={busy} onClick={() => run('info')}>
      <Link2 className="mr-2 inline" size={16} />Client portal</button> :
      <fieldset disabled={busy} className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <button type="button" aria-label="Close portal controls" className="float-right" onClick={() => { setPortal(null); setPin(''); }}><X size={18}/></button>
        <h2 className="font-semibold">Client portal · {portal.exists ? portal.active ? 'Enabled' : 'Disabled' : 'No link'}</h2>
        <p>Read-only access expires 30 days after the event. For extra privacy, share the PIN separately.</p>
        {portal.exists && <>
          <p>Expires {new Date(portal.expiresAt).toLocaleDateString('en-GB',{timeZone:'Africa/Dar_es_Salaam'})} · {portal.accessCount} visits
            {portal.lastAccessedAt && ' · Last opened ' + new Date(portal.lastAccessedAt).toLocaleString()}</p>
          {pin ? <p role="status" className="rounded-lg bg-amber-100 p-3">PIN <strong className="tracking-widest">{pin}</strong> · Save it now. It disappears when you close this panel.</p> :
            <p>Lost the PIN? Regenerate the link to get a new one.</p>}
          {portal.active && <>
            <input className="w-full rounded-lg border p-2" aria-label="Client link" readOnly value={url} onFocus={e => e.target.select()}/>
            <div className="flex flex-wrap gap-2">
              <button className={button} onClick={async () => {
                try { await navigator.clipboard.writeText(url); toast.success('Link copied'); }
                catch { toast.error('Select the link above and copy it manually'); }
              }}>Copy link</button>
              <a className={button} href={'https://wa.me/?text=' + encodeURIComponent('View your event updates here. I will share your PIN separately. ' + url)} target="_blank" rel="noreferrer">Share via WhatsApp</a>
              <a className={button} href={url} target="_blank" rel="noreferrer">Preview portal</a>
            </div>
            <details className="rounded-lg border border-slate-200 bg-white p-3">
              <summary className="cursor-pointer font-medium text-blue-800">Send link and PIN by SMS</summary>
              <p className="my-3 text-slate-600">The client will receive both in one Swahili message. Verify the number before sending.</p>
              <form onSubmit={sendSms} className="flex flex-wrap items-end gap-3">
                <label>Client mobile number
                  <input name="phone" type="tel" required autoComplete="off" placeholder="07XX XXX XXX"
                    className="mt-1 block w-full rounded-lg border border-slate-300 p-2" />
                </label>
                {!pin && <label>Saved portal PIN
                  <input name="savedPin" type="password" required pattern="[0-9]{6}" inputMode="numeric" maxLength={6}
                    autoComplete="off" className="mt-1 block w-36 rounded-lg border border-slate-300 p-2"/>
                </label>}
                <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 font-medium text-white disabled:opacity-50">
                  {busy ? 'Please wait…' : 'Send SMS'}
                </button>
              </form>
            </details>
          </>}
          {portal.sms?.length > 0 && <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">SMS delivery history</h3>
              <button type="button" className={button} onClick={() => run('info')}>Refresh status</button>
            </div>
            {tracking && <p className="mt-1 text-xs text-slate-500">Delivery checks start after five minutes. This list refreshes automatically.</p>}
            <ul className="mt-2 max-h-80 divide-y divide-slate-100 overflow-auto">
              {portal.sms.map(item => <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="mr-auto">
                  <p className="font-medium">+{item.destination}</p>
                  <time className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleString('en-GB', { timeZone: 'Africa/Dar_es_Salaam' })} EAT</time>
                </div>
                <span className={'rounded-full px-2.5 py-1 text-xs font-medium ' +
                  (item.status === 'delivered' ? 'bg-emerald-50 text-emerald-800' :
                    ['rejected', 'undelivered'].includes(item.status) ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-800')}>
                  {statuses[item.status]}
                </span>
                {item.canRetry && <form className="flex flex-wrap gap-2" onSubmit={e => sendSms(e, item)}>
                  {!pin && <input name="savedPin" type="password" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6}
                    autoComplete="off" aria-label="Saved portal PIN" placeholder="Saved PIN" className="w-28 rounded-lg border border-slate-300 p-2"/>}
                  <button type="submit" className={button}>Resend SMS</button>
                </form>}
              </li>)}
            </ul>
          </section>}
          {portal.caps.branding && <form className="flex flex-wrap items-center gap-2" onSubmit={e => {
            e.preventDefault(); run('brand', Object.fromEntries(new FormData(e.currentTarget)));
          }}>
            <input name="brand" maxLength={60} className="rounded-lg border p-2" aria-label="Portal title" placeholder="Custom portal title" defaultValue={portal.brand || ''}/>
            <input name="accent" type="color" aria-label="Accent colour" defaultValue={portal.accent || '#047857'}/>
            <button className={button}>Save branding</button>
          </form>}
        </>}
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => run('generate')}>{portal.exists ? 'Regenerate link and PIN' : 'Generate link and PIN'}</button>
          {portal.exists && <>
            <button className={button} onClick={() => run(portal.active ? 'disable' : 'enable')}>{portal.active ? 'Disable' : 'Enable'}</button>
            <button className={button + ' text-red-700'} onClick={() => run('revoke')}>Revoke link</button>
          </>}
        </div>
      </fieldset>}
  </div>;
}
