import { BellRing } from 'lucide-react';

const dateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Dar_es_Salaam', dateStyle: 'medium', timeStyle: 'short',
});

const statuses = {
  processing: ['Sending', 'bg-blue-50 text-blue-800'],
  replaced: ['Replaced by manual send', 'bg-slate-100 text-slate-700'],
  skipped: ['Skipped', 'bg-slate-100 text-slate-700'],
  pending: ['Pending', 'bg-amber-50 text-amber-800'],
  sent: ['Sent', 'bg-teal-50 text-teal-800'],
  failed: ['Failed', 'bg-rose-50 text-rose-800'],
};

export default function ScheduledReminders({ event }) {
  const rows = event.scheduledReminders;
  if (!event.packageSnapshot?.reminders || event.eventType === 'contribution') return null;

  return (
    <section aria-labelledby="schedule-heading" className="mb-6 overflow-hidden rounded-xl border border-slate-200 text-sm">
      <header className="bg-slate-50 px-4 py-3">
        <h3 id="schedule-heading" className="flex items-center gap-2 font-semibold text-slate-900">
          <BellRing size={17} className="text-blue-600" /> Scheduled reminders
        </h3>
        <p className="mt-1 text-xs text-slate-600">Manual and automatic reminders share the same package limit. SMS fallback uses no extra round.</p>
      </header>
      {!rows ? (
        <p className="p-4 text-slate-600">Reminder schedule unavailable.</p>
      ) : !rows.length ? (
        <p className="p-4 text-slate-600">{event.isInitialMessageSent || event.cancelled || !event.active
          ? 'No reminders were scheduled for this event.'
          : 'Eligible reminder dates will appear after the initial invitations are sent.'}</p>
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {rows.map(row => {
              const [label, color] = statuses[row.status] || ['Unknown', 'bg-slate-100 text-slate-700'];
              return (
                <li key={row.id} className="grid grid-cols-[1fr_auto] items-center gap-2 px-4 py-3 sm:grid-cols-[1fr_2fr_2fr_auto]">
                  <span className="font-medium text-slate-900">Reminder {row.reminder_number}</span>
                  <span className="col-start-1 text-slate-700 sm:col-auto">
                    <span className="block text-xs text-slate-500">Scheduled (EAT)</span>
                    <time dateTime={row.scheduled_at}>{dateTime.format(new Date(row.scheduled_at))}</time>
                  </span>
                  <span className="col-start-1 text-slate-700 sm:col-auto">
                    <span className="block text-xs text-slate-500">Sent (EAT)</span>
                    {row.sent_at ? <time dateTime={row.sent_at}>{dateTime.format(new Date(row.sent_at))}</time> : '—'}
                  </span>
                  <span className={`col-start-2 row-start-1 rounded-full px-2.5 py-1 text-xs font-medium sm:col-auto sm:row-auto ${color}`}>{label}</span>
                </li>
              );
            })}
          </ul>
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Sent means the system processed the reminder. Individual guest delivery may vary.</p>
        </>
      )}
    </section>
  );
}
