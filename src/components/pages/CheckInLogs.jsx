import React, { useState, useEffect } from 'react';
import Layout from '../layout/Layout';
import { useNavigate } from 'react-router-dom';
import api from "../../utils/api";
import { Download } from 'lucide-react';
import { toast } from 'react-toastify';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const CheckInLogs = () => {
  const navigate=useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [hasAccess, setHasAccess] = useState(null);

     //update page title
  useEffect(() => {
    document.title = "Check In Logs";
  }, []);

    

  // Fetch events from backend
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const token = localStorage.getItem("token");
       const res = await api.get("/api/getallevents", {
    headers: {
      Authorization: `Bearer ${token}`, // 👈 send token here
    },
  }); 
        const { events } = res.data;
        setEvents(events);
        setFilteredEvents(events);
        setHasAccess(true);
      } catch (error) {
        if(error.response && error.response.status === 403) {
          setHasAccess(false);}
      }
    };
    fetchEvents();
  }, []);

  // 🔒 Handle redirect cleanly before rendering page content
  useEffect(() => {
    if (hasAccess === false) {
      navigate("/403", { replace: true });
    }
  }, [hasAccess, navigate]);

  // Filter events based on search term
  useEffect(() => {
    if (searchTerm === '') {
      setFilteredEvents(events);
    } else {
      const filtered = events.filter(event =>
        event.eventName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEvents(filtered);
    }
  }, [searchTerm, events]);

  const handleEventSelect = async (event) => {
    try {
      const res = await api.get(`/api/events/checkins/${event.id}`,{
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`, //  send token here
        },
      });
      setSelectedEvent({ ...event, checkIns: res.data });
    } catch {
      // Keep the event list visible when check-ins cannot be loaded.
    }
  };

  const handleBackToEvents = () => {
    setSelectedEvent(null);
    setSearchTerm('');
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  if (selectedEvent) {
    return (
      <EventCheckInDetail 
        event={selectedEvent} 
        onBack={handleBackToEvents}
        formatDate={formatDate}
      />
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <header className="text-center mb-5">
            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Event Check-in Logs</h1>
            <p className="mt-3 text-xl text-gray-500">Select an event to view check-in details</p>
          </header>
          
          <div className="mb-4">
            <div className="relative max-w-2xl mx-auto">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search events by title or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.length > 0 ? (
              filteredEvents.map(event => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onSelect={handleEventSelect}
                  formatDate={formatDate}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-10">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="mt-2 text-lg font-medium text-gray-900">No events found</h3>
                <p className="mt-1 text-gray-500">No events match your search criteria.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};




const EventCard = ({ event, onSelect, formatDate }) => {
 return (
  <div 
    className="flex flex-col rounded-lg shadow-lg overflow-hidden cursor-pointer hover:shadow-xl transition-shadow duration-300 bg-white"
    onClick={() => onSelect(event)}
  >
    <div className="flex-shrink-0 bg-gray-600 px-4 py-1 sm:px-5 sm:py-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h3 className="text-base sm:text-lg font-medium text-white line-clamp-1">{event.eventName}</h3>
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs sm:text-sm font-medium bg-blue-800 text-blue-100 self-start sm:self-auto">
          {event.totalGuests || 0} attendees
        </span>
      </div>
    </div>
    
    <div className="flex-1 px-4 py-4 sm:px-5 sm:py-5 flex flex-col">
      <div className="flex-1 space-y-2">
        <p className="text-sm font-medium text-blue-600">
          {formatDate(event.eventDate)}
        </p>
        <p className="text-lg sm:text-xl font-semibold text-gray-900 line-clamp-2">
          {event.location}
        </p>
        <div>
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs sm:text-sm font-medium bg-green-100 text-green-800">
            {event.scannedGuestsCount || 0} check-ins recorded
          </span>
        </div>
      </div>
      
      <div className="mt-2 pt-4 border-t border-gray-200">
        <div className="flex justify-between items-center">
          <span className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-500">
            View check-in logs
            <svg className="ml-1 h-4 w-4 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L12.586 11H5a1 1 0 110-2h7.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  </div>
);
};

const EventCheckInDetail = ({ event, onBack, formatDate }) => {
  const [guestSearch, setGuestSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const normalizedGuestSearch = guestSearch.trim().toLowerCase();
  const filteredCheckIns = event.checkIns.filter((log) => {
    if (!normalizedGuestSearch) return true;

    return [log.firstName, log.lastName, log.phone].some((value) =>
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
          <div class="footer">Checked-in guest report for ${escapeHtml(event.eventName)}</div>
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
  <Layout>
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={onBack}
          className="flex items-center text-blue-600 hover:text-blue-800 font-medium transition-colors duration-200"
        >
          <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          Back to Events
        </button>
        <button
          type="button"
          onClick={handleExportPdf}
          disabled={event.checkIns.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export checked-in guests PDF
        </button>
        </div>

        {/* Event Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 overflow-hidden shadow-lg rounded-xl mb-6">
          <div className="px-5 py-4">
            <h1 className="text-2xl font-bold text-white mb-1">{event.eventName}</h1>
            <p className="text-blue-100 font-medium">
              {formatDate(event.eventDate)} • {event.location}
            </p>
          </div>
        </div>
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg border border-blue-100">
            <div className="px-4 py-4 sm:p-5">
              <dt className="text-sm font-medium text-blue-600 truncate">Total Attendees</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{event.totalGuests}</dd>
            </div>
          </div>
          
          <div className="bg-white overflow-hidden shadow rounded-lg border border-green-100">
            <div className="px-4 py-4 sm:p-5">
              <dt className="text-sm font-medium text-green-600 truncate">Check-ins Recorded</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">{event.scannedGuestsCount || 0}</dd>
            </div>
          </div>
          
          <div className="bg-white overflow-hidden shadow rounded-lg border border-purple-100">
            <div className="px-4 py-4 sm:p-5">
              <dt className="text-sm font-medium text-purple-600 truncate">Check-in Rate</dt>
              <dd className="mt-1 text-2xl font-bold text-gray-900">
                {event.totalGuests
                  ? Math.round((event.scannedGuestsCount / event.totalGuests) * 100)
                  : 0}%
              </dd>
            </div>
          </div>
        </div>
        
        {/* Check-in Logs */}
        <div className="bg-white shadow-lg rounded-xl overflow-hidden border border-gray-100">
          <div className="px-5 py-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50">
            <h3 className="text-lg font-bold text-gray-800">Check-in Logs</h3>
            <p className="text-sm text-gray-600 mt-0.5">All recorded check-ins for this event</p>
            <div className="relative mt-3 max-w-md">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path fillRule="evenodd" d="M9 3a6 6 0 104.472 10.002l3.263 3.263a1 1 0 001.414-1.414l-3.263-3.263A6 6 0 009 3zm-4 6a4 4 0 118 0 4 4 0 01-8 0z" clipRule="evenodd" />
              </svg>
              <input
                type="search"
                value={guestSearch}
                onChange={(searchEvent) => {
                  setGuestSearch(searchEvent.target.value);
                  setCurrentPage(1);
                }}
                placeholder="First name, last name, or phone number"
                aria-label="Search check-in logs"
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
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
    </div>
  </Layout>
);
};

export default CheckInLogs;
