import MessageNote from './MessageNote';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../layout/Layout';
import { toast } from 'react-toastify';
import { ArrowLeft, CalendarDays, Clock, FileSpreadsheet, LoaderCircle, MapPin, Ticket, Upload } from 'lucide-react';
import api from "../../utils/api";

export default function EventForm({ event, eventId }) {
  const editing = Boolean(event);
  const destination = editing ? `/viewevents/${eventId}` : '/events';
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    invitationNote: event?.invitationNote || '',
    reminderNote: event?.reminderNote || '',
    name: event?.eventName || '',
    date: event?.eventDate?.split('T')[0] || '',
    endDate: (event?.eventEndDate || event?.endDate || event?.eventDate)?.split('T')[0] || '',
    time: event?.eventTime || '',
    endTime: event?.eventEndTime || '',
    location: event?.location || '',
    locationUrl: event?.locationUrl || '',
    description: event?.description || '',
    category: event?.category || 'personal',
    package: editing ? 'saved' : '',
    excelFile: null,
    fileName: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = editing ? `Edit Event - ${event.eventName}` : "Create Event - eCards";
  }, [editing, event]);

  const [available, setAvailable] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/api/event-packages', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      const active = data.items.filter(p => p.active);
      setAvailable(active);
      if (!editing && active.length) setFormData(old => ({ ...old, package: active[0].id }));
    }).catch(() => { if (!controller.signal.aborted) toast.error('Could not load event packages.'); });
    return () => controller.abort();
  }, [editing]);

  const selected = formData.package === 'saved' ? event?.packageSnapshot : available.find(p => p.id === formData.package);
  const packages = available.map(p => ({ value: p.id, label: `${p.name} · TSh ${p.price.toLocaleString('en-US')} / card` }));
  if (editing) packages.unshift({ value: 'saved', label: `${event.packagename} · agreed rate (TSh ${event.packageSnapshot?.price?.toLocaleString('en-US')})` });
  const handleChange = (e) => {
    const { name, value } = e.target;

    // Apply input restrictions for name (event name)
    if (name === 'name') {
      // Allow letters, spaces, numbers, and '&' only
      const allowedChars = value.replace(/[^a-zA-Z0-9\s&]/g, '');
      setFormData(prev => ({
        ...prev,
        [name]: allowedChars
      }));
    }
    // Apply input restrictions for location
    else if (name === 'location') {
      // Allow letters, spaces, and comma only
      const allowedChars = value.replace(/[^a-zA-Z0-9\s,]/g, '');
      setFormData(prev => ({
        ...prev,
        [name]: allowedChars
      }));
    }
    // Apply input restrictions for description
    else if (name === 'description') {
      // Allow letters, spaces, numbers, and '&' only
      const allowedChars = value.replace(/[^a-zA-Z0-9\s&]/g, '');
      setFormData(prev => ({
        ...prev,
        [name]: allowedChars
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    if (name === 'date' && (!formData.endDate || (editing && value > formData.endDate))) {
      setFormData(prev => ({
        ...prev,
        endDate: value
      }));
    }

    // Clear error when user starts typing
    setErrors(prev => {
      const next = { ...prev, [name]: '' };
      if (['date', 'endDate', 'time'].includes(name) && formData.endTime) next.endTime = '';
      return next;
    });
  };

  const handleExcelChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!/\.(xlsx?|csv)$/i.test(file.name)) {
      e.target.value = '';
      setFormData(prev => ({ ...prev, excelFile: null, fileName: '' }));
      setErrors(prev => ({ ...prev, excelFile: 'Choose an XLSX, XLS or CSV file.' }));
      return;
    }
    setFormData(prev => ({ ...prev, excelFile: file, fileName: file.name }));
    setErrors(prev => ({ ...prev, excelFile: '' }));
  };

  const validateForm = () => {
    const newErrors = {};

    // Event Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Event name is required';
    } else if (!/^[a-zA-Z0-9\s&]+$/.test(formData.name)) {
      newErrors.name = 'Event name can only contain letters, numbers, spaces, and & symbol';
    } else if (formData.name.trim().length < 3) {
      newErrors.name = 'Event name must be at least 3 characters';
    } else if (formData.name.trim().length > 100) {
      newErrors.name = 'Event name cannot exceed 100 characters';
    }

    // Location validation
    if (!formData.location.trim()) {
      newErrors.location = 'Location is required';
    } else if (!/^[a-zA-Z0-9\s,]+$/.test(formData.location)) {
      newErrors.location = 'Location can only contain letters, numbers, spaces, and commas';
    } else if (formData.location.trim().length < 3) {
      newErrors.location = 'Location must be at least 3 characters';
    } else if (formData.location.trim().length > 200) {
      newErrors.location = 'Location cannot exceed 200 characters';
    }

    // Location URL validation
    if (
      selected?.maps && formData.locationUrl.trim() &&
      !/^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(formData.locationUrl.trim())
    ) {
      newErrors.locationUrl = 'Please enter a valid Google Maps URL';
    }

    // Description validation
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (!/^[a-zA-Z0-9\s&]+$/.test(formData.description)) {
      newErrors.description = 'Description can only contain letters, numbers, spaces, and & symbol';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    } else if (formData.description.trim().length > 500) {
      newErrors.description = 'Description cannot exceed 500 characters';
    }

    // Date validations
    if (!formData.date) {
      newErrors.date = 'Start date is required';
    }

    if (!formData.endDate) {
      newErrors.endDate = 'End date is required';
    }

    // Time validations
    if (!formData.time) {
      newErrors.time = 'Start time is required';
    }

    if (!formData.endTime) {
      newErrors.endTime = 'End time is required';
    }

    // Category validation
    if (!formData.category) {
      newErrors.category = 'Category is required';
    }

    // Package validation
    if (!selected) {
      newErrors.package = 'Package type is required';
    }

    // Excel file validation
    if (!editing && !formData.excelFile) {
      newErrors.excelFile = 'Choose a guest list file.';
    }

    setErrors(newErrors);

    // If there are errors, don't proceed with time validation
    if (Object.keys(newErrors).length > 0) {
      return false;
    }

    // Validate event times
    const timeValidation = validateEventTimes();
    if (!timeValidation.isValid) {
      setErrors({ endTime: timeValidation.message });
      return false;
    }

    return true;
  };

  const validateEventTimes = () => {
    if (!formData.date || !formData.endDate || !formData.time || !formData.endTime) {
      return { isValid: false, message: 'Please fill in all date and time fields' };
    }

    const startDateTime = new Date(`${formData.date}T${formData.time}`);
    const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

    if (endDateTime <= startDateTime) {
      return {
        isValid: false,
        message: 'End date and time must be after start date and time'
      };
    }

    const durationInDays = (endDateTime - startDateTime) / (1000 * 60 * 60 * 24);
    if (durationInDays > 30) {
      return {
        isValid: false,
        message: 'Event duration cannot exceed 30 days'
      };
    }

    const now = new Date();
    if (startDateTime < now) {
      return {
        isValid: false,
        message: 'Event start time cannot be in the past'
      };
    }

    return { isValid: true, message: '' };
  };

  const calculateEventDuration = () => {
    if (!formData.date || !formData.endDate || !formData.time || !formData.endTime) {
      return '';
    }

    const startDateTime = new Date(`${formData.date}T${formData.time}`);
    const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`);

    const durationMs = endDateTime - startDateTime;
    if (durationMs <= 0) return null;
    const durationHours = Math.floor(durationMs / (1000 * 60 * 60));
    const durationMinutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));

    if (durationHours < 1) {
      return `${durationMinutes} minutes`;
    } else if (durationHours === 1 && durationMinutes === 0) {
      return '1 hour';
    } else if (durationHours === 1) {
      return `1 hour ${durationMinutes} minutes`;
    } else if (durationMinutes === 0) {
      return `${durationHours} hours`;
    } else {
      return `${durationHours} hours ${durationMinutes} minutes`;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    if (loading) return;
    if (!validateForm()) {
      requestAnimationFrame(() => e.target.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      const data = new FormData();
      data.append("name", formData.name);
      data.append("date", formData.date);
      data.append("time", formData.time);
      data.append("endTime", formData.endTime);
      data.append("location", formData.location);
      data.append("locationUrl", selected?.maps ? formData.locationUrl : "");
      data.append("description", formData.description);
      data.append("category", formData.category);
      if (selected.customInvitation) data.append('invitationNote', formData.invitationNote);
      if (selected.customReminder && selected.reminders) data.append('reminderNote', formData.reminderNote);
      data.append("package", selected.name);
      data.append("packageId", selected.id);
      data.append("keepPackage", String(formData.package === 'saved'));
      data.append("endDate", formData.endDate);
      if (formData.excelFile) data.append("excelFile", formData.excelFile);
      if (!editing) data.append("event_type", "invitation");

      const options = { headers: { Authorization: `Bearer ${token}` } };
      const res = editing
        ? await api.put(`/api/events/update/${eventId}`, data, options)
        : await api.post('/api/events', data, options);

      toast.success(res.data.message || (editing ? 'Event updated successfully!' : 'Event created successfully!'));
      setTimeout(() => navigate(destination), 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save the event.');
      setLoading(false);
    }
  };

  const categories = [
    { value: 'personal', label: 'Personal' },
    { value: 'business', label: 'Business' },
    { value: 'education', label: 'Education' },
    { value: 'entertainment', label: 'Entertainment' },
    { value: 'other', label: 'Other' }
  ];

  const eventDuration = calculateEventDuration();
  const today = new Date().toLocaleDateString('sv-SE');
  const card = 'min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6';
  const heading = 'flex items-center gap-2 text-base font-semibold text-slate-900';

  function field(name, label, { options, hint, type = 'text', ...props } = {}) {
    const control = {
      id: name, name, value: formData[name], onChange: handleChange,
      'aria-required': name !== 'locationUrl',
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] || hint ? name + '-help' : undefined,
      className: 'block min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 aria-invalid:border-rose-500',
      ...props,
    };
    return (
      <div className="min-w-0">
        <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
        {options ? (
          <select {...control}>
            {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        ) : type === 'textarea' ? <textarea {...control} /> : <input {...control} type={type} />}
        {(errors[name] || hint) && (
          <p id={name + '-help'} className={`mt-1.5 text-xs ${errors[name] ? 'text-rose-700' : 'text-slate-500'}`}>
            {errors[name] || hint}
          </p>
        )}
      </div>
    );
  }

  return (
    <Layout>
      <div className="mx-auto max-w-6xl py-3 sm:py-6">
        <Link to={destination} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700">
          <ArrowLeft size={17} /> {editing ? 'Back to event' : 'All events'}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{editing ? 'Edit event' : 'Create new event'}</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">
          {editing ? 'The Google Maps link and guest list replacement are optional.' : 'All fields are required except the Google Maps link.'}
        </p>

        <form onSubmit={handleSubmit} aria-busy={loading}>
          <fieldset disabled={loading} className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-5">
              <section className={card}>
                <h2 className={heading}><Ticket size={18} className="text-blue-600" /> Event details</h2>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
                  {field('name', 'Event name', {
                    placeholder: 'e.g. Asha & Daniel Wedding', maxLength: 100,
                    hint: 'Use letters, numbers, spaces and &.',
                  })}
                  {field('category', 'Category', { options: categories })}
                </div>
                {field('description', 'Description', {
                  type: 'textarea', rows: 3, maxLength: 500, placeholder: 'Describe your event',
                  hint: `At least 10 characters. Use letters, numbers, spaces and &. · ${formData.description.length}/500`,
                })}
              </section>

              <section className={card}>
                <h2 className={heading}><CalendarDays size={18} className="text-blue-600" /> Schedule</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field('date', 'Start date', { type: 'date', min: today })}
                  {field('time', 'Start time', { type: 'time' })}
                  {field('endDate', 'End date', { type: 'date', min: formData.date || today })}
                  {field('endTime', 'End time', { type: 'time' })}
                </div>
                <p className="flex items-center gap-2 text-sm text-slate-600" aria-live="polite">
                  <Clock size={15} /> {eventDuration ? `Duration · ${eventDuration}` : 'Events can last up to 30 days.'}
                </p>
              </section>
            </div>

            <div className="min-w-0 space-y-5">
              <section className={card}>
                <h2 className={heading}><MapPin size={18} className="text-blue-600" /> Venue</h2>
                {field('location', 'Location', {
                  placeholder: 'Venue, city', maxLength: 200,
                  hint: 'Use letters, numbers, spaces and commas.',
                })}
                {selected?.maps && field('locationUrl', 'Google Maps link (optional)', { type: 'url', placeholder: 'https://maps.app.goo.gl/…' })}
              </section>

              <section className={card}>
                <h2 className={heading}><FileSpreadsheet size={18} className="text-blue-600" /> Invitation setup</h2>
                {field('package', 'Package', { options: packages, hint: selected && `${selected.scanners} scanner(s) · ${selected.reminders} reminder(s) · ${selected.calls} call(s) per unconfirmed guest` })}
                {selected && (
                  <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-950">
                    <p>{['QR check-in', selected.maps && 'Google Maps', selected.rsvp && 'RSVP', selected.attendance && 'Attendance reports',
                      selected.customInvitation && 'Invitation notes', selected.thankYou && 'Thank-you messages'].filter(Boolean).join(' · ')}</p>
                    <p className="mt-1 text-xs">{selected.additionalGuests
                      ? 'Additional cards are billed at the selected rate.'
                      : 'You can replace guests within the original card count. Choose another package to add cards.'}</p>
                  </div>
                )}
                {selected?.customInvitation && <MessageNote invitation event={{ ...formData, packageSnapshot: selected }} value={formData.invitationNote}
                  onChange={invitationNote => setFormData(prev => ({ ...prev, invitationNote }))}/>}
                {selected?.customReminder && selected.reminders > 0 && <MessageNote event={formData} value={formData.reminderNote}
                  onChange={reminderNote => setFormData(prev => ({ ...prev, reminderNote }))}/>}
                <div>
                  <label htmlFor="excelFile" className="mb-1.5 block text-sm font-medium text-slate-700">{editing ? 'Replace guest list (optional)' : 'Guest list'}</label>
                  <div className="relative flex flex-col items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center hover:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500">
                    <input type="file" id="excelFile" name="excelFile" accept=".xlsx,.xls,.csv"
                      onChange={handleExcelChange} aria-required={!editing} aria-invalid={!!errors.excelFile}
                      aria-describedby="file-help" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                    {formData.fileName ? (
                      <>
                        <FileSpreadsheet size={22} className="text-teal-700" />
                        <span className="max-w-full text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{formData.fileName}</span>
                      </>
                    ) : <Upload size={22} className="text-slate-500" />}
                    <span className="text-sm font-semibold text-blue-700">{formData.fileName ? 'Replace file' : 'Choose guest list'}</span>
                    <span id="file-help" className={`text-xs ${errors.excelFile ? 'text-rose-700' : 'text-slate-500'}`}>
                      {errors.excelFile || 'XLSX, XLS or CSV'}
                    </span>
                  </div>
                  {editing && (
                    <div className="mt-2 text-xs text-slate-600" aria-live="polite">
                      {formData.excelFile ? (
                        <>
                          <p className="text-amber-800">Saving will replace the current guest list and generate new guest codes.</p>
                          <button type="button" className="mt-2 font-medium text-blue-700 hover:underline"
                            onClick={e => {
                              e.currentTarget.form.elements.excelFile.value = '';
                              setFormData(prev => ({ ...prev, excelFile: null, fileName: '' }));
                            }}>
                            Keep existing guest list
                          </button>
                        </>
                      ) : <p>Leave this empty to keep the existing guest list.</p>}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </fieldset>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <button type="button" disabled={loading} onClick={() => navigate('/events')}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60">
              {loading && <LoaderCircle size={16} className="animate-spin" />}
              {editing ? (loading ? 'Saving…' : 'Save changes') : (loading ? 'Creating…' : 'Create event')}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
