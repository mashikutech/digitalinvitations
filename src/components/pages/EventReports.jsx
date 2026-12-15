import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Download, LoaderCircle, MapPin, Search } from 'lucide-react';
import { saveAs } from 'file-saver';
import { toast } from 'react-toastify';
import Layout from '../layout/Layout';
import api from '../../utils/api';

const panel = 'rounded-xl border border-slate-200 bg-white shadow-sm';
const pageSize = 10;
const statusColors = {
  Accepted: 'bg-teal-50 text-teal-800',
  Declined: 'bg-rose-50 text-rose-700',
  'Checked-in': 'bg-teal-50 text-teal-800',
  'Fully Checked-in': 'bg-teal-50 text-teal-800',
  'Partially Checked-in': 'bg-amber-50 text-amber-800',
};

function Badge({ value }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${statusColors[value] || 'bg-slate-100 text-slate-600'}`}>
      {value || 'No response'}
    </span>
  );
}

function Attendance({ report }) {
  const peak = Math.max(1, ...report.timeline.map(slot => slot.count));
  const counts = [
    ['Guests invited', report.totalInvited],
    ['Checked in', report.totalCheckedIn],
    ['Not checked in', Math.max(0, report.totalInvited - report.totalCheckedIn)],
  ];

  return (
    <>
      <section aria-label="Attendance summary" className={`${panel} grid grid-cols-2 overflow-hidden lg:grid-cols-4`}>
        <div className="flex flex-col justify-center gap-2 bg-slate-900 p-4 text-white sm:p-6">
          <h2 className="text-sm text-slate-200">Attendance rate</h2>
          <p className="text-3xl font-semibold tracking-tight">{report.attendanceRate}%</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-700" aria-hidden="true">
            <div className="h-full rounded-full bg-teal-400" style={{ width: Math.min(100, report.attendanceRate) + '%' }} />
          </div>
        </div>
        {counts.map(([label, count]) => (
          <div key={label} className="flex flex-col justify-center gap-2 border-slate-100 p-4 even:border-l sm:p-6 max-lg:nth-[n+3]:border-t lg:border-l">
            <h2 className="text-sm text-slate-600">{label}</h2>
            <p className="text-3xl font-semibold tracking-tight">{count}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${panel} p-5 sm:p-6`}>
          <h2 className="font-semibold">Invitation breakdown</h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            {[
              ['Single invitations', report.singleInvites],
              ['Guest checked in', report.singleCheckedIn],
              ['Double invitations', report.doubleInvites],
              ['One guest checked in', report.doublePartial],
              ['Both guests checked in', report.doubleFull],
            ].map(([label, value], index) => (
              <div key={label} className={`flex justify-between gap-3 py-2.5 ${index === 0 || index === 2 ? 'font-semibold' : 'pl-4 text-slate-600'}`}>
                <dt>{label}</dt><dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={`${panel} p-5 sm:p-6`}>
          <h2 className="font-semibold">Check-in timeline</h2>
          <p className="mt-1 text-sm text-slate-500">Invitations scanned per hour. Double invitations count once.</p>
          {report.timeline.length ? (
            <dl className="mt-5 max-h-52 space-y-3 overflow-y-auto pr-2 text-sm">
              {report.timeline.map(slot => (
                <div key={slot.time} className="grid grid-cols-[7rem_1fr] items-center gap-2">
                  <dt className="text-slate-600">{slot.time}</dt>
                  <dd className="flex items-center gap-3 font-medium">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: (slot.count / peak) * 100 + '%' }} />
                    </div>
                    <span className="min-w-6 text-right">{slot.count}</span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : <p className="py-12 text-center text-sm text-slate-500">No timed check-ins recorded.</p>}
        </section>
      </div>
    </>
  );
}

function GuestList({ guests }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const query = search.trim().toLowerCase();
  const matches = guests.filter(guest => !query || guest.name?.toLowerCase().includes(query));
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, matches.length);
  const button = 'rounded-lg border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 disabled:opacity-40';

  return (
    <section className={`${panel} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:px-6">
        <h2 className="font-semibold">Guest list <span className="ml-1 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{matches.length}</span></h2>
        <label className="relative w-full sm:max-w-xs">
          <Search size={16} aria-hidden="true" className="absolute left-3 top-3 text-slate-400" />
          <input type="search" value={search} placeholder="Search by guest name" aria-label="Search by guest name"
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </label>
      </div>
      {matches.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" aria-label="Guest attendance">
            <thead className="bg-slate-50 text-xs text-slate-600">
              <tr>{['Guest', 'Invitation', 'RSVP', 'Check-in status', 'Check-in time'].map(label => (
                <th key={label} scope="col" className="whitespace-nowrap px-5 py-3">{label}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matches.slice(start, end).map((guest, index) => (
                <tr key={start + index} className="hover:bg-slate-50">
                  <td className="min-w-40 px-5 py-4 font-medium">{guest.name}</td>
                  <td className="px-5 py-4 capitalize text-slate-600">{guest.type}</td>
                  <td className="px-5 py-4"><Badge value={guest.rsvp} /></td>
                  <td className="px-5 py-4"><Badge value={guest.status} /></td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">{guest.scannedAt || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="py-12 text-center text-sm text-slate-500">{query ? 'No matching guests.' : 'No guests on this list yet.'}</p>}
      {matches.length > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-sm text-slate-600">
          <span>{start + 1}–{end} of {matches.length}</span>
          <div className="flex gap-2">
            <button className={button} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <button className={button} disabled={end === matches.length} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}
    </section>
  );
}

export default function EventReport() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setReport(null);
    api.get(`/api/events/reports/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (!data) return setError('No report available.');
        document.title = `${data.eventName} - Event Report`;
        setReport(data);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load the event report.');
      });
    return () => controller.abort();
  }, [id, retry]);

  async function downloadReport() {
    setDownloading(true);
    try {
      const { data } = await api.get(`/api/events/report/pdf/${id}`, { responseType: 'blob' });
      saveAs(data, `event-report-${report.eventName}.pdf`);
    } catch {
      toast.error('Could not download the PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-5 py-3 text-slate-900 tabular-nums sm:py-6">
        <Link to={`/viewevents/${id}`} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700">
          <ArrowLeft size={17} /> Back to event
        </Link>
        {error ? (
          <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
            {error} <button onClick={() => setRetry(value => value + 1)} className="ml-2 font-medium underline">Retry</button>
          </p>
        ) : !report ? (
          <p role="status" className="py-16 text-center text-sm text-slate-500">Loading report…</p>
        ) : (
          <>
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{report.eventName}</h1>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                  <span className="flex items-center gap-2"><CalendarDays size={16} />{report.date}</span>
                  {report.venue && <span className="flex items-center gap-2"><MapPin size={16} />{report.venue}</span>}
                </div>
              </div>
              <button disabled={downloading} onClick={downloadReport}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-60">
                {downloading ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}
                {downloading ? 'Downloading…' : 'Download PDF'}
              </button>
            </header>
            <Attendance report={report} />
            <GuestList guests={report.guestList} />
          </>
        )}
      </div>
    </Layout>
  );
}
