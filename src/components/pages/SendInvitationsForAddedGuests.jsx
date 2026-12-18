import MessageNote from './MessageNote';
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../layout/Layout";
import api from "../../utils/api";

const SendInvitationsForAddedGuests = () => {
  const [events, setEvents] = useState([]);
  const [invitationNote, setInvitationNote] = useState('');
  const [selectedEvent, setSelectedEvent] = useState("");
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);

  useEffect(() => {
    document.title = "Send Invitations to Added Guests - eCards";

    const fetchEvents = async () => {
      try {
        const response = await api.get("/api/getallevents");
        setEvents(Array.isArray(response.data?.events) ? response.data.events : []);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load events");
      } finally {
        setLoadingEvents(false);
      }
    };

    fetchEvents();
  }, []);

  const sendInvitations = async (event) => {
    event.preventDefault();
    if (!selectedEvent) {
      toast.error("Please select an event");
      return;
    }

    try {
      setSending(true);
      setSendProgress(0);

      const response = await api.post(
        "/api/invitations/send/SMS/addedguests",
        {
          eventId: selectedEvent, invitationNote,
          addedGuestsOnly: true,
        },
        {
          onUploadProgress: (progressEvent) => {
            if (!progressEvent.total) return;
            setSendProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total),
            );
          },
        },
      );

      setSendProgress(100);
      toast.success(
        response.data?.message || "Invitations sent to added guests successfully",
      );
      setSelectedEvent("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send invitations");
    } finally {
      setSending(false);
    }
  };

  const availableEvents = events.filter((event) => {
    if (!event.packageSnapshot?.additionalGuests) return false;
    const eventDate = new Date(event.eventDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return !event.cancelled && eventDate >= today;
  });

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <header className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-gray-800 md:text-3xl">
              Send Invitations to Added Guests
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Send invitation messages only to guests added after the original guest list.
            </p>
          </header>

          <form
            onSubmit={sendInvitations}
            className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <div>
              <label htmlFor="added-guests-event" className="mb-2 block text-sm font-medium text-gray-700">
                Select Event <span className="text-red-500">*</span>
              </label>
              <select
                id="added-guests-event"
                value={selectedEvent}
                onChange={(event) => { setSelectedEvent(event.target.value); const chosen = events.find(item => item.id === event.target.value); setInvitationNote(chosen?.packageSnapshot?.customInvitation ? chosen.invitationNote || '' : ''); }}
                disabled={loadingEvents || sending}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              >
                <option value="">
                  {loadingEvents ? "Loading events..." : "-- Select an Event --"}
                </option>
                {availableEvents.map((event) => (
                  <option key={event.id} value={event.id} disabled={!!event.integrationOrder && event.integrationOrder.status !== 'APPROVED'}>
      {event.integrationOrder && event.integrationOrder.status !== 'APPROVED' ? 'Awaiting approval · ' : ''}
                    {event.eventName || event.name || "Untitled Event"}
                    {event.eventDate
                      ? ` - ${new Date(event.eventDate).toLocaleDateString()}`
                      : ""}
                  </option>
                ))}
              </select>
                {events.find(item => item.id === selectedEvent)?.packageSnapshot?.customInvitation && (
                  <MessageNote invitation expanded event={events.find(item => item.id === selectedEvent)}
                    value={invitationNote} onChange={setInvitationNote}/>
                )}
              {!loadingEvents && availableEvents.length === 0 && (
                <p className="mt-2 text-sm text-amber-600">No active events are available.</p>
              )}
            </div>

            {sending && (
              <div>
                <div className="mb-1 flex justify-between text-xs text-gray-600">
                  <span>Sending invitations</span>
                  <span>{sendProgress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${sendProgress}%` }} />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedEvent || sending}
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              <Send className="mr-2 h-4 w-4" />
              {sending ? "Sending..." : "Send to Added Guests"}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default SendInvitationsForAddedGuests;
