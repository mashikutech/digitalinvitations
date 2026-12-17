import { companyEmail, companyLocation } from '../../utils/brand';
import { useState, useEffect } from 'react';
import Layout from '../layout/Layout';
import { useNavigate } from 'react-router-dom';
import api from "../../utils/api";
import { ArrowLeft, ChevronRight, Download, LoaderCircle, MapPin, Search, CalendarDays } from 'lucide-react';
import { toast } from 'react-toastify';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const formatDate = (date) => date
  ? new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  : 'Date unavailable';

const rate = ({ totalGuests, scannedGuestsCount }) =>
  totalGuests > 0 ? Math.round(100 * (scannedGuestsCount || 0) / totalGuests) : 0;

function Progress({ event }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
      <div className="h-full rounded-full bg-teal-600" style={{ width: Math.min(rate(event), 100) + '%' }} />
    </div>
  );
}

function SearchField({ placeholder, value, onChange }) {
  return (
    <label className="relative block w-full sm:max-w-xs">
      <Search size={16} aria-hidden="true" className="absolute left-3 top-3 text-slate-400" />
      <input type="search" aria-label={placeholder} placeholder={placeholder} value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
    </label>
  );
}

const CheckInLogs = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [opening, setOpening] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    document.title = 'Check-in Logs';
    const controller = new AbortController();
    api.get('/api/getallevents', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      signal: controller.signal,
    }).then(({ data }) => setEvents(data.events.filter(e => e.packageSnapshot?.attendance))).catch((err) => {
      if (controller.signal.aborted) return;
      if (err.response?.status === 403) navigate('/403', { replace: true });
      else setError('Could not load events.');
    });
    return () => controller.abort();
  }, [navigate, retry]);

  const handleEventSelect = async (event) => {
    setOpening(event.id);
    setError('');
    try {
      const res = await api.get(`/api/events/checkins/${event.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setSelectedEvent({ ...event, checkIns: res.data });
    } catch {
      setError(`Could not load check-ins for ${event.eventName}. Select the event to try again.`);
    } finally {
      setOpening(null);
    }
  };

  if (selectedEvent) {
    return <EventCheckInDetail event={selectedEvent} onBack={() => setSelectedEvent(null)} />;
  }

  const query = searchTerm.trim().toLowerCase();
  const results = (events || []).filter(event =>
    [event.eventName, event.location].some(value => String(value || '').toLowerCase().includes(query))
  );

  return (
    <Layout>
      <div className="mx-auto max-w-6xl py-3 sm:py-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Check-in logs</h1>
        <p className="mt-1 text-sm text-slate-600">Select an event to review guest arrivals and export the check-in report.</p>
        <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <h2 className="font-semibold text-slate-900">Events
              {events && <span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{results.length}</span>}
            </h2>
            <SearchField placeholder="Search events or venues" value={searchTerm} onChange={setSearchTerm} />
          </div>
          {error && <div role="alert" className="bg-red-50 px-5 py-3 text-sm text-red-800">
            {error}
            {!events && <button className="ml-2 underline" onClick={() => { setError(''); setRetry(retry + 1); }}>Retry</button>}
          </div>}
          {!events && !error && <p role="status" className="py-16 text-center text-sm text-slate-500">Loading events…</p>}
          {events && !results.length && <div className="px-4 py-16 text-center text-sm text-slate-600">
            <CalendarDays className="mx-auto mb-3 text-slate-400" />
            {query ? 'No events match your search.' : 'No events available.'}
            {query && <button className="mx-auto mt-2 block font-medium text-blue-700" onClick={() => setSearchTerm('')}>Clear search</button>}
          </div>}
          <ul className="divide-y divide-slate-100">
            {results.map(event => (
              <li key={event.id}>
                <button type="button" disabled={opening !== null} onClick={() => handleEventSelect(event)}
                  className="group grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 py-5 text-left transition hover:bg-slate-50 focus-visible:outline-blue-600 focus-visible:-outline-offset-2 sm:px-6 lg:grid-cols-[1fr_15rem_auto] lg:gap-x-8">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 group-hover:text-blue-700 [overflow-wrap:anywhere]">{event.eventName}</div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                      <span className="flex items-center gap-1.5"><CalendarDays size={15} />{formatDate(event.eventDate)}</span>
                      {event.location && <span className="flex items-center gap-1.5 [overflow-wrap:anywhere]"><MapPin size={15} className="shrink-0" />{event.location}</span>}
                    </div>
                  </div>
                  <div className="col-span-2 space-y-2 lg:col-span-1">
                    <div className="flex justify-between text-sm tabular-nums text-slate-600">
                      <span>{event.scannedGuestsCount || 0} of {event.totalGuests || 0} checked in</span>
                      <span className="font-semibold text-teal-700">{rate(event)}%</span>
                    </div>
                    <Progress event={event} />
                  </div>
                  <span className="col-start-2 row-start-1 text-slate-400 group-hover:text-blue-700 lg:col-start-3">
                    {opening === event.id ? <LoaderCircle aria-label="Loading check-ins" className="animate-spin" size={20} /> : <ChevronRight size={20} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Layout>
  );
};

const EventCheckInDetail = ({ event, onBack }) => {
  const [guestSearch, setGuestSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const normalizedGuestSearch = guestSearch.trim().toLowerCase();
  const filteredCheckIns = event.checkIns.filter((log) => {
    if (!normalizedGuestSearch) return true;

    return [ [log.firstName, log.lastName].filter(Boolean).join(' '), log.phone, log.guestCode ].some((value) =>
      String(value || '').toLowerCase().includes(normalizedGuestSearch)
    );
  });
  const totalPages = Math.ceil(filteredCheckIns.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentCheckIns = filteredCheckIns.slice(indexOfFirstItem, indexOfLastItem);

  const handleExportPdf = () => {
    if (event.checkIns.length === 0) {
      toast.error('There are no checked-in guests to export');
      return;
    }

    const generatedAt = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const eventDate = event.eventDate
      ? new Date(event.eventDate).toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : 'N/A';
    const rows = event.checkIns
      .map((log, index) => {
        const guestName = [log.firstName, log.lastName].filter(Boolean).join(' ') || 'N/A';
        const scannedBy = [
          log.scannedByUser?.firstName,
          log.scannedByUser?.lastName,
        ].filter(Boolean).join(' ') || 'N/A';
        const scannedAt = log.scannedAt
          ? new Date(log.scannedAt).toLocaleString()
          : 'N/A';

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(guestName)}</td>
            <td>${escapeHtml(log.guestCode || 'N/A')}</td>
            <td>${escapeHtml(log.phone || 'N/A')}</td>
            <td>${escapeHtml(scannedBy)}</td>
            <td>${escapeHtml(scannedAt)}</td>
            <td>${escapeHtml(log.remainednumberofscans ?? 'N/A')}</td>
          </tr>
        `;
      })
      .join('');
    const reportWindow = window.open('', '_blank', 'width=1100,height=800');

    if (!reportWindow) {
      toast.error('Please allow pop-ups to export the PDF');
      return;
    }

    reportWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${escapeHtml(event.eventName)} - Check-in Report</title>
          <style>
            @page { size: A4 landscape; margin: 14mm; }
            * { box-sizing: border-box; }
            body { color: #111827; font-family: Arial, sans-serif; margin: 0; }
            .header { border-bottom: 2px solid #2563eb; display: flex; justify-content: space-between; margin-bottom: 18px; padding-bottom: 12px; }
            h1 { font-size: 22px; margin: 0 0 6px; }
            .event-name { color: #1d4ed8; font-size: 16px; font-weight: 700; }
            .meta { color: #4b5563; font-size: 11px; line-height: 1.6; text-align: right; }
            .details { border: 1px solid #d1d5db; border-radius: 8px; display: grid; gap: 12px; grid-template-columns: repeat(3, 1fr); margin-bottom: 16px; padding: 12px; }
            .label { color: #6b7280; font-size: 10px; margin-bottom: 3px; text-transform: uppercase; }
            .value { font-size: 13px; font-weight: 600; }
            table { border-collapse: collapse; font-size: 10px; width: 100%; }
            th, td { border: 1px solid #d1d5db; padding: 7px; text-align: left; vertical-align: top; }
            th { background: #eff6ff; color: #1e3a8a; font-size: 9px; text-transform: uppercase; }
            tr:nth-child(even) td { background: #f9fafb; }
            .footer { border-top: 1px solid #d1d5db; color: #6b7280; font-size: 10px; margin-top: 18px; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>Checked-in Guests Report</h1>
              <div class="event-name">${escapeHtml(event.eventName)}</div>
            </div>
            <div class="meta">
              <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
              <div><strong>Checked-in guests:</strong> ${event.checkIns.length}</div>
            </div>
          </div>
          <div class="details">
            <div><div class="label">Event date</div><div class="value">${escapeHtml(eventDate)}</div></div>
            <div><div class="label">Location</div><div class="value">${escapeHtml(event.location || 'N/A')}</div></div>
            <div><div class="label">Total invited guests</div><div class="value">${escapeHtml(event.totalGuests ?? 'N/A')}</div></div>
          </div>
          <table>
            <thead><tr><th>#</th><th>Guest Name</th><th>Guest Code</th><th>Phone Number</th><th>Scanned By</th><th>Scanned At</th><th>Scans Remaining</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="footer">Checked-in guest report for ${escapeHtml(event.eventName)}<br />MashikuTech eCards | ${companyEmail} | ${companyLocation}</div>
          <script>
            window.onload = function () {
              setTimeout(function () { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `);
    reportWindow.document.close();
  };

  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 6;

    if (totalPages <= maxVisiblePages) {
      for (let page = 1; page <= totalPages; page += 1) {
        pageNumbers.push(page);
      }
      return pageNumbers;
    }

    pageNumbers.push(1);
    let startPage = Math.max(2, currentPage - 2);
    let endPage = Math.min(totalPages - 1, currentPage + 2);

    if (currentPage <= 3) endPage = maxVisiblePages - 1;
    if (currentPage >= totalPages - 2) startPage = totalPages - (maxVisiblePages - 2);
    if (startPage > 2) pageNumbers.push('...');

    for (let page = startPage; page <= endPage; page += 1) {
      pageNumbers.push(page);
    }

    if (endPage < totalPages - 1) pageNumbers.push('...');
    pageNumbers.push(totalPages);
    return pageNumbers;
  };

  const pageNumbers = getPageNumbers();

  return (
  <Layout breadcrumbLabel={event.eventName}>
    <div className="mx-auto max-w-6xl py-3 sm:py-6">
      <button onClick={onBack} className="mb-5 flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline">
        <ArrowLeft size={16} /> All events
      </button>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 [overflow-wrap:anywhere]">{event.eventName}</h1>
          <p className="mt-1 text-sm text-slate-600">{[formatDate(event.eventDate), event.location].filter(Boolean).join(' · ')}</p>
        </div>
        <button onClick={handleExportPdf} disabled={!event.checkIns.length}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300">
          <Download size={16} /> Export PDF
        </button>
      </div>
      <dl className="mb-5 grid grid-cols-2 gap-y-4 rounded-xl border border-slate-200 bg-white py-5 text-sm text-slate-600 shadow-sm sm:grid-cols-3">
        <div className="border-r border-slate-200 px-4 sm:px-6">
          <dt>Total guests</dt><dd className="mt-1 text-2xl font-semibold text-slate-900">{event.totalGuests || 0}</dd>
        </div>
        <div className="px-4 sm:border-r sm:border-slate-200 sm:px-6">
          <dt>Checked in</dt><dd className="mt-1 text-2xl font-semibold text-teal-700">{event.scannedGuestsCount || 0}</dd>
        </div>
        <div className="col-span-2 px-4 sm:col-span-1 sm:px-6">
          <dt>Check-in rate</dt>
          <dd className="mt-1 grid grid-cols-[auto_1fr] items-center gap-4 text-2xl font-semibold text-slate-900">{rate(event)}%<Progress event={event} /></dd>
        </div>
      </dl>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <h2 className="font-semibold text-slate-900">Guest check-ins</h2>
          <SearchField placeholder="Search by name, phone or code" value={guestSearch}
            onChange={(value) => { setGuestSearch(value); setCurrentPage(1); }} />
        </div>
          {filteredCheckIns.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Guest Name</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Guest Code</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Phone Number</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Scanned By</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Scanned At</th>
                      <th className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Scans Remaining</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {currentCheckIns.map((log) => {
                      const guestName = [log.firstName, log.lastName].filter(Boolean).join(' ');
                      const scannedBy = [
                        log.scannedByUser?.firstName,
                        log.scannedByUser?.lastName
                      ].filter(Boolean).join(' ');

                      return (
                        <tr key={log.id} className="transition-colors hover:bg-blue-50/50">
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">{guestName || 'N/A'}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">{log.guestCode || 'N/A'}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">{log.phone || 'N/A'}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">{scannedBy || 'N/A'}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                            {log.scannedAt ? new Date(log.scannedAt).toLocaleString() : 'N/A'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              log.remainednumberofscans === 0
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {log.remainednumberofscans ?? 'N/A'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row">
                  <p className="text-xs text-gray-700">
                    Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredCheckIns.length)} of {filteredCheckIns.length} records
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page - 1)}
                      disabled={currentPage === 1}
                      className="rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Previous
                    </button>

                    {pageNumbers.map((page, index) =>
                      page === '...' ? (
                        <span key={`ellipsis-${index}`} className="px-2 py-1 text-xs text-gray-500">
                          ...
                        </span>
                      ) : (
                        <button
                          type="button"
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`rounded px-2 py-1 text-xs ${
                            currentPage === page
                              ? 'bg-blue-600 text-white'
                              : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => page + 1)}
                      disabled={currentPage === totalPages}
                      className="rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-10">
              <div className="mx-auto h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900">
                {event.checkIns.length > 0 ? 'No matching check-ins' : 'No check-ins recorded'}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {event.checkIns.length > 0
                  ? `No guests match “${guestSearch.trim()}”.`
                  : 'Check-ins will appear here once guests start arriving'}
              </p>
            </div>
          )}
        </div>
    </div>
  </Layout>
);
};

export default CheckInLogs;
