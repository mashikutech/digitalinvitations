import { useEffect, useRef, useState } from "react";
import { FileSpreadsheet, Upload, X } from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../layout/Layout";
import api from "../../utils/api";

const ALLOWED_EXTENSIONS = [".xlsx", ".xls"];

const getExtension = (fileName) =>
  fileName.slice(fileName.lastIndexOf(".")).toLowerCase();

const AddInvited = () => {
  const fileInputRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [excelFile, setExcelFile] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    document.title = "Add Invited Guests - eCards";

    const fetchEvents = async () => {
      try {
        const response = await api.get("/api/getallevents");
        setEvents(Array.isArray(response.data?.events) ? response.data.events.filter(
          event => event.active && !event.cancelled && event.packageSnapshot?.additionalGuests
        ) : []);
      } catch (error) {
        setEvents([]);
        toast.error(error.response?.data?.message || "Failed to load events");
      } finally {
        setLoadingEvents(false);
      }
    };

    fetchEvents();
  }, []);

  const clearFile = () => {
    setExcelFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_EXTENSIONS.includes(getExtension(file.name))) {
      clearFile();
      toast.error("Please select an Excel file (.xlsx or .xls)");
      return;
    }

    setExcelFile(file);
    setUploadProgress(0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedEvent) {
      toast.error("Please select an event");
      return;
    }
    if (!excelFile) {
      toast.error("Please select an Excel file");
      return;
    }

    const formData = new FormData();
    formData.append("eventId", selectedEvent);
    formData.append("excelFile", excelFile);

    try {
      setUploading(true);
      setUploadProgress(0);
      const response = await api.post("/api/events/addinvited", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (!progressEvent.total) return;
          setUploadProgress(
            Math.round((progressEvent.loaded * 100) / progressEvent.total),
          );
        },
      });

      toast.success(response.data?.message || "Guests added successfully");
      setSelectedEvent("");
      clearFile();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add guests");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <header className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-gray-800 md:text-3xl">
              Add Invited Guests
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Select an event and upload its guest list.
            </p>
          </header>

          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <div>
              <label htmlFor="event" className="mb-2 block text-sm font-medium text-gray-700">
                Event <span className="text-red-500">*</span>
              </label>
              <select
                id="event"
                value={selectedEvent}
                onChange={(event) => {
                  setSelectedEvent(event.target.value);
                  clearFile();
                }}
                disabled={loadingEvents || uploading}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              >
                <option value="">
                  {loadingEvents ? "Loading events..." : "-- Select an Event --"}
                </option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.eventName || event.name || "Untitled Event"}
                    {event.eventDate
                      ? ` - ${new Date(event.eventDate).toLocaleDateString()}`
                      : ""}
                  </option>
                ))}
              </select>
              {selectedEvent && <p className="mt-2 text-sm text-slate-600">
                Each additional card costs TSh {events.find(e => e.id === selectedEvent)?.packageSnapshot.price.toLocaleString('en-US')}.
              </p>}
              {!loadingEvents && events.length === 0 && (
                <p className="mt-2 text-sm text-amber-600">No events with additional guest registration are available.</p>
              )}
            </div>

            <div>
              <label htmlFor="guest-file" className="mb-2 block text-sm font-medium text-gray-700">
                Guest list <span className="text-red-500">*</span>
              </label>
              <div className={`rounded-lg border-2 border-dashed p-6 text-center ${selectedEvent ? "border-gray-300" : "border-gray-200 bg-gray-50"}`}>
                <FileSpreadsheet className="mx-auto h-10 w-10 text-green-600" />
                <p className="mt-3 text-sm text-gray-700">
                  Excel columns: FirstName, LastName, PhoneNumber, Type
                </p>
                <input
                  ref={fileInputRef}
                  id="guest-file"
                  type="file"
                  accept=".xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={handleFileChange}
                  disabled={!selectedEvent || uploading}
                  className="mt-4 block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
                />
              </div>

              {excelFile && (
                <div className="mt-3 flex items-center justify-between rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
                  <span className="truncate">{excelFile.name}</span>
                  <button type="button" onClick={clearFile} disabled={uploading} aria-label="Remove selected file" className="ml-3 rounded p-1 hover:bg-green-100">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {uploading && (
              <div>
                <div className="mb-1 flex justify-between text-xs text-gray-600">
                  <span>Uploading guest list</span><span>{uploadProgress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedEvent || !excelFile || uploading}
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              <Upload className="mr-2 h-4 w-4" />
              {uploading ? "Uploading..." : "Upload Guest List"}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default AddInvited;
