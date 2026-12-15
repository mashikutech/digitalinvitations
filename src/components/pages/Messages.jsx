import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageSquareText, RefreshCw } from 'lucide-react';
import Layout from '../layout/Layout';
import api from '../../utils/api';

const PAGE_SIZE = 20;

const formatReceivedAt = (value) => {
  if (!value) return 'Unknown time';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString();
};

const safeMediaUrl = (value) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const Messages = () => {
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [messages, setMessages] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Messages';
    const controller = new AbortController();

    const loadMessages = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/api/whatsapp/inbound-messages', {
          params: { page, limit: PAGE_SIZE },
          signal: controller.signal,
        });
        setMessages(Array.isArray(response.data?.messages) ? response.data.messages : []);
        setPagination(response.data?.pagination || { page, limit: PAGE_SIZE, total: 0, totalPages: 1 });
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setMessages([]);
        setError(requestError.response?.data?.message || 'Could not load messages. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadMessages();
    return () => controller.abort();
  }, [page, refreshKey]);

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const total = Number(pagination.total) || 0;

  return (
    <Layout>
      <div className="mx-auto max-w-5xl py-4 sm:py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">WhatsApp messages</h2>
            <p className="mt-1 text-sm text-gray-600">Inbound messages received from your contacts</p>
          </div>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-4 py-3 text-sm text-gray-600 sm:px-6">
            {loading ? 'Loading messages…' : `${total} ${total === 1 ? 'message' : 'messages'}`}
          </div>

          {error ? (
            <div role="alert" className="px-4 py-10 text-center sm:px-6">
              <p className="text-sm text-red-700">{error}</p>
              <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="mt-3 text-sm font-medium text-blue-700 hover:underline">
                Try again
              </button>
            </div>
          ) : loading ? (
            <div role="status" className="px-4 py-12 text-center text-sm text-gray-500">Loading messages…</div>
          ) : messages.length === 0 ? (
            <div className="px-4 py-12 text-center text-gray-500">
              <MessageSquareText size={32} className="mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm">No inbound messages found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table aria-label="Inbound WhatsApp messages" className="w-full min-w-[800px] table-fixed divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
                  <tr>
                    <th scope="col" className="w-[20%] px-4 py-3">Sender</th>
                    <th scope="col" className="px-4 py-3">Message</th>
                    <th scope="col" className="w-32 px-4 py-3">Type</th>
                    <th scope="col" className="w-40 px-4 py-3">Recipient</th>
                    <th scope="col" className="w-40 px-4 py-3">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700 [overflow-wrap:anywhere]">
                  {messages.map((message) => {
                    const mediaUrl = safeMediaUrl(message.mediaUrl);
                    const content = message.text || message.caption;
                    return (
                      <tr key={message.id} className="align-top hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900">{message.contactName || message.from || 'Unknown sender'}</p>
                          {message.contactName && message.from && <p className="mt-1 text-xs text-gray-500">{message.from}</p>}
                        </td>
                        <td className="space-y-1 px-4 py-3">
                          {content && <p className="whitespace-pre-wrap text-gray-800">{content}</p>}
                          {mediaUrl && (
                            <a href={mediaUrl} target="_blank" rel="noopener noreferrer" className="block font-medium text-blue-700 hover:underline">
                              Open media
                            </a>
                          )}
                          {!content && !mediaUrl && '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-block max-w-full rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                            {message.messageType || 'MESSAGE'}
                          </span>
                        </td>
                        <td className="px-4 py-3">{message.to || '—'}</td>
                        <td className="px-4 py-3 text-gray-600">
                          <time dateTime={message.receivedAt || undefined}>{formatReceivedAt(message.receivedAt)}</time>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!error && !loading && total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 sm:px-6">
              <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setPage((current) => current - 1)} disabled={page <= 1} className="inline-flex items-center gap-1 rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
                  <ChevronLeft size={16} /> Previous
                </button>
                <button type="button" onClick={() => setPage((current) => current + 1)} disabled={page >= totalPages} className="inline-flex items-center gap-1 rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Messages;
