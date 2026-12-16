import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Pencil, Check, X } from 'lucide-react';
import { toast } from 'react-toastify';
import Layout from '../layout/Layout';
import { usePermissions } from '../../context/PermissionContext';
import api from '../../utils/api';

const features = {
  clientPortal: 'Client tracking portal', deliveryTracking: 'Portal invitation delivery',
  portalPdf: 'Portal PDF reports', portalExcel: 'Portal Excel reports', portalBranding: 'Personalized portal branding',
  maps: 'Google Maps directions', rsvp: 'RSVP tracking', additionalGuests: 'Additional guests',
  attendance: 'Attendance reports', customInvitation: 'Custom invitation note',
  customReminder: 'Custom reminder text', thankYou: 'Thank-you messages', customThankYou: 'Custom thank-you text',
};
const numbers = [
  ['price', 'TSh per card', 1, 10000000], ['scanners', 'Scanner accounts', 1, 1000],
  ['reminders', 'Reminder rounds', 0, 2], ['calls', 'Calls per unconfirmed guest', 0, 2],
];
const input = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-normal focus:outline-blue-600';
const primary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50';
const url = '/api/event-packages';

export default function EventPackages() {
  const { canManagePackages } = usePermissions();
  const [catalog, setCatalog] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!canManagePackages) return;
    document.title = 'Event packages - eCards';
    const controller = new AbortController();
    api.get(url, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setCatalog(data); })
      .catch(() => { if (!controller.signal.aborted) setError('Could not load packages.'); });
    return () => controller.abort();
  }, [canManagePackages, reload]);

  if (!canManagePackages) return <Navigate to="/403" replace />;

  function change(key, value) {
    const next = { ...draft, [key]: value };
    if (!next.thankYou) next.customThankYou = false;
    if (!Number(next.reminders)) next.customReminder = false;
    setDraft(next);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const item = { ...draft };
    for (const [key] of numbers) item[key] = Number(item[key]);
    const payload = { item, revision: catalog.revision };
    try {
      const { data } = await (item.id ? api.put(url + '/' + item.id, payload) : api.post(url, payload));
      setCatalog(data);
      setDraft(null);
      toast.success('Package saved. Existing events keep their agreed terms.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save package.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-6 py-6 text-slate-900">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Event packages</h1>
            <p className="mt-1 text-sm text-slate-600">Set prices and features for your business. Existing events keep their agreed terms.</p>
          </div>
          {catalog && !draft && <button className={primary} onClick={() => setDraft({
            ...catalog.items[0], id: undefined, name: '', active: true,
          })}><Plus size={17} /> New package</button>}
        </header>
        {error && <div role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">{error}
          <button className="ml-3 underline" onClick={() => { setError(''); setDraft(null); setCatalog(null); setReload(n => n + 1); }}>Reload packages</button>
        </div>}
        {!catalog && !error && <p role="status">Loading packages…</p>}
        {draft && (
          <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <fieldset disabled={saving} className="space-y-5">
              <legend className="text-lg font-semibold">{draft.id ? 'Edit package' : 'New package'}</legend>
              <div className="grid gap-4 text-sm font-medium sm:grid-cols-2 lg:grid-cols-3">
                <label>Package name<input autoFocus required maxLength={50} className={input} value={draft.name} onChange={e => change('name', e.target.value)} /></label>
                {numbers.map(([key, label, min, max]) => (
                  <label key={key}>{label}<input type="number" required min={min} max={max} className={input}
                    value={draft[key]} onChange={e => change(key, e.target.value)} /></label>
                ))}
                <label className="flex items-center gap-2"><input type="checkbox" checked={draft.active} onChange={e => change('active', e.target.checked)} /> Available for new events</label>
              </div>
              <div className="grid gap-4 border-y border-slate-100 py-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(features).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 has-disabled:opacity-50">
                    <input type="checkbox" className="size-4 accent-blue-700" checked={draft[key]}
                      disabled={(key === 'customReminder' && !Number(draft.reminders)) || (key === 'customThankYou' && !draft.thankYou)}
                      onChange={e => change(key, e.target.checked)} />{label}
                  </label>
                ))}
              </div>
              <div className="flex gap-4">
                <button className={primary}>{saving ? 'Saving…' : 'Save package'}</button>
                <button type="button" className="text-sm font-medium" onClick={() => { setDraft(null); setError(''); }}>Cancel</button>
              </div>
            </fieldset>
          </form>
        )}
        {catalog && !draft && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-center text-sm">
              <thead className="bg-slate-50">
                <tr><th className="p-5 text-left">Package comparison</th>
                  {catalog.items.map(item => <th key={item.id} className="min-w-36 max-w-60 break-words p-4">
                    {item.name}
                    {!item.active && <span className="block text-xs text-amber-700">Inactive</span>}
                    <button aria-label={`Edit ${item.name}`} onClick={() => setDraft(item)} className="mx-auto mt-2 flex items-center gap-1 text-xs font-medium text-blue-700"><Pencil size={13} /> Edit</button>
                  </th>)}
                </tr>
              </thead>
              <tbody>
                {[...numbers, ...Object.entries(features)].map(([key, label]) => (
                  <tr key={key} className="border-t border-slate-100 hover:bg-slate-50">
                    <th scope="row" className="whitespace-nowrap px-5 py-3 text-left font-medium text-slate-700">{label}</th>
                    {catalog.items.map(item => <td key={item.id} className="px-4 py-3">
                      {typeof item[key] === 'boolean'
                        ? item[key] ? <Check aria-label="Included" className="mx-auto text-teal-700" size={18} /> : <X aria-label="Excluded" className="mx-auto text-slate-400" size={16} />
                        : <span className={key === 'price' ? 'text-lg font-semibold text-blue-700' : ''}>{item[key].toLocaleString('en-US')}</span>}
                    </td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-sm leading-6 text-slate-600">All packages include personalized card design, unique QR codes, WhatsApp delivery, SMS fallback, delivery tracking, QR check-in and guest list PDF export. Additional cards use the agreed event rate.</p>
      </div>
    </Layout>
  );
}
