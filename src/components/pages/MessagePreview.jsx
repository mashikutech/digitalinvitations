import { useEffect, useState } from 'react';
import { ChevronDown, Eye, Image as ImageIcon } from 'lucide-react';
import api from '../../utils/api';

export default function MessagePreview({ event, kind, value, expanded = false }) {
  const [open, setOpen] = useState(expanded);
  const [channel, setChannel] = useState('whatsapp');
  const [result, setResult] = useState(null);
  const [revision, retry] = useState(0);
  const eventName = event?.eventName ?? event?.name?.toUpperCase();
  const eventDate = (event?.eventDate || event?.date)?.slice(0, 10);
  const eventTime = event?.eventTime || event?.time;
  const location = event?.eventName ? event.location : event?.location?.toUpperCase();
  const draft = JSON.stringify({ kind, value, eventName, eventDate, eventTime, location, rsvp: event?.packageSnapshot?.rsvp });
  const ready = kind === 'manual' ? !!value.trim() : !!(eventName?.trim() && eventDate && eventTime && location?.trim());
  const current = result?.draft === draft ? result : null;
  useEffect(() => {
    if (!ready || !open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post('/api/messages/preview', JSON.parse(draft), { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ draft, data });
      } catch {
        if (!controller.signal.aborted) setResult({ draft, error: true });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [draft, open, ready, revision]);
  const whatsapp = channel === 'whatsapp';
  const title = { invitation: 'Invitation', manual: 'Reminder', scheduled: 'Scheduled reminder' }[kind];
  return <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white text-sm text-slate-800">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
      className="flex w-full items-center gap-2 p-3 text-left font-semibold hover:bg-slate-50">
      <Eye size={17}/>{title} preview<ChevronDown size={16} className={'ml-auto ' + (open ? 'rotate-180' : '')}/>
    </button>
    {open && <div className="border-t border-slate-100">
      <div className="flex gap-1 p-2">
        {['whatsapp','sms'].map(key => <button type="button" key={key} aria-pressed={channel === key}
          onClick={() => setChannel(key)} className="flex-1 rounded-lg px-2 py-2 font-medium text-slate-600 aria-pressed:bg-slate-900 aria-pressed:text-white">
          {key === 'sms' ? 'SMS fallback' : 'WhatsApp'}
        </button>)}
      </div>
      {!ready ? <p className="p-4 text-slate-600">{kind === 'manual' ? 'Type a message to preview it.' : 'Enter the event name, date, time and venue to preview.'}</p> :
        current?.error ? <p role="alert" className="p-4 text-rose-700">Preview unavailable. <button type="button" className="underline" onClick={() => { setResult(null); retry(n => n+1); }}>Retry</button></p> :
        !current ? <p role="status" className="p-4 text-slate-500">Updating preview…</p> :
        <>
          <div className={whatsapp ? 'bg-[#e5efe9] p-4' : 'bg-slate-100 p-4'}>
            <div className="max-w-md overflow-hidden rounded-2xl rounded-tl-sm bg-white shadow-sm">
              {whatsapp && kind === 'invitation' && <div className="m-2 flex items-center justify-center gap-2 rounded-xl bg-amber-50 py-5 font-serif text-amber-900">
                <ImageIcon size={18}/>Guest invitation card
              </div>}
              <p lang="sw" className="whitespace-pre-wrap p-4 leading-relaxed [overflow-wrap:anywhere]">{current.data[channel]}</p>
              {whatsapp && current.data.footer && <p lang="sw" className="whitespace-pre-wrap px-4 pb-3 text-xs text-slate-500">{current.data.footer}</p>}
              {whatsapp && current.data.buttons.map(text => <div key={text} className="border-t border-slate-100 p-2 text-center font-medium text-teal-700">{text}</div>)}
            </div>
          </div>
          <p className="p-3 text-xs leading-5 text-slate-600">
            {kind === 'invitation' ? 'Sample guest and card details.' : 'Sample guest name.'}
            {whatsapp && (current.data.approximate ? ' Approved template unavailable. Wording is approximate.' : ' Approved Infobip template.')}
            {!whatsapp && ' This SMS is used if WhatsApp delivery fails.'}
          </p>
        </>}
    </div>}
  </section>;
}
