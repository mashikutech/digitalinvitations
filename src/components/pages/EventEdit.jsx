import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../layout/Layout';
import EventForm from './EventForm';
import api from '../../utils/api';

export default function EditEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/api/events/eventdetails/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ id, event: data.event });
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 403) navigate('/403', { replace: true });
        else setResult({ id, error: error.response?.data?.message || 'Could not load event details.' });
      });
    return () => controller.abort();
  }, [id, navigate, retry]);

  if (result?.id === id && result.event) {
    return <EventForm key={id} event={result.event} eventId={id} />;
  }

  return (
    <Layout>
      <div className="mx-auto max-w-6xl py-6 text-sm text-slate-600">
        {result?.id === id ? (
          <div role="alert" className="rounded-xl border border-slate-200 bg-white p-6">
            <p>{result.error || 'Event not found.'}</p>
            <div className="mt-4 flex gap-4 font-medium text-blue-700">
              <button onClick={() => { setResult(null); setRetry(value => value + 1); }}>Retry</button>
              <Link to="/events">All events</Link>
            </div>
          </div>
        ) : <p role="status" className="py-12 text-center">Loading event details…</p>}
      </div>
    </Layout>
  );
}
