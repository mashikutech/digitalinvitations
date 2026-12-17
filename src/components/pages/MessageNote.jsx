import MessagePreview from './MessagePreview';
import { useState } from 'react';
import { toast } from 'react-toastify';
import api from '../../utils/api';

export default function MessageNote({ invitation = false, value, onChange, event, expanded }) {
  const limit = invitation ? 200 : 500;
  return <div className="my-4 rounded-xl border border-slate-200 bg-white p-4">
    <label className="block text-sm font-medium text-slate-800">
      {invitation ? 'Invitation note' : 'Reminder note'} <span className="font-normal text-slate-500">(optional)</span>
      <textarea rows={3} maxLength={limit} value={value} onChange={e => onChange(e.target.value)}
        placeholder={invitation ? 'Mfano: Tafadhali vaa rangi ya bluu.' : 'Mfano: Tafadhali fika dakika 30 kabla ya hafla.'}
        className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal focus:ring-2 focus:ring-blue-500"/>
    </label>
    <div className="mt-2 flex items-start justify-between gap-3 text-xs text-slate-500">
      <p>{invitation ? 'Appears after the event name on WhatsApp and in the SMS fallback.' :
        'Added to scheduled reminders with the event details. You can edit the message before sending manually.'}</p>
      <span className="shrink-0">{value.length}/{limit}</span>
    </div>
    <MessagePreview kind={invitation ? 'invitation' : 'scheduled'} event={event} value={value} expanded={expanded}/>
  </div>;
}

export function ReminderNoteEditor({ event, onSave }) {
  const [value, setValue] = useState(event.reminderNote || '');
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const { data } = await api.put('/api/events/' + event.id + '/reminder-note', { reminderNote: value });
      setValue(data.reminderNote || '');
      onSave(data.reminderNote);
      toast.success('Future reminder note updated');
    } catch (error) { toast.error(error.response?.data?.message || 'Could not save reminder note'); }
    finally { setBusy(false); }
  }
  return <details className="mb-4 rounded-xl border border-slate-200 p-4">
    <summary className="cursor-pointer text-sm font-semibold text-slate-800">Customize future reminders</summary>
    <fieldset disabled={busy}>
      <MessageNote expanded event={event} value={value} onChange={setValue}/>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">Clear the note to restore standard wording. Saving does not send a reminder.</p>
        <button type="button" disabled={value === (event.reminderNote || '')} onClick={save}
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Save note</button>
      </div>
    </fieldset>
  </details>;
}
