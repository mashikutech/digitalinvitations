import { useState } from 'react';
import { Link2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../utils/api';

const button = 'rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-50';
export default function PortalControls({ id }) {
  const [portal, setPortal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState('');
  async function run(action, extra = {}) {
    if (portal?.exists && ['generate','revoke'].includes(action) &&
      !window.confirm('The current link and all open client sessions will stop working. Continue?')) return;
    setBusy(true);
    try {
      const { data } = await api.post('/api/events/' + id + '/client-portal', { action, ...extra });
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
        <p>Read-only access expires 30 days after the event. Share the PIN separately.</p>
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
          </>}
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
