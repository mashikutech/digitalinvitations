import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Layout from '../layout/Layout';
import { usePermissions } from '../../context/PermissionContext';
import { hasPermission } from '../../utils/Permission';
import { ToastContainer, toast } from 'react-toastify';
import api from "../../utils/api";
import { Check, Download, LoaderCircle, Send, X } from 'lucide-react';

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guests, setGuests] = useState([]);
  const [guestSearch, setGuestSearch] = useState('');
  const [updating, setUpdating] = useState(false);
  const [resendingGuestId, setResendingGuestId] = useState(null);
  const [updatingRsvp, setUpdatingRsvp] = useState(null);
  const [downloadingGuestId, setDownloadingGuestId] = useState(null);
  
  // New states for scan permissions management
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [, setTenants] = useState([]);
  const [, setScanners] = useState([]);
  const [, setAvailableTenants] = useState([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);

  //dealing with permissions
  const { permissions } = usePermissions();
  const canDeleteEvent = hasPermission(permissions, 'event_delete');
  const canEditEvent = hasPermission(permissions, 'event_edit');
  const canMarkEventAsCompleted = hasPermission(permissions, 'event_mark_completed');
  const canCancelEvent = hasPermission(permissions, 'event_cancel');
  const canManageScanners = hasPermission(permissions, 'event_manage_scanners');
  const canViewReports = hasPermission(permissions, 'event_view_report');

  const [hasAccess, setHasAccess] = useState(null);

  // Check if a date is in the past
  const isDatePast = (dateString) => {
    const eventDate = new Date(dateString);
    const currentDate = new Date();
    // Reset time parts to compare only dates
    eventDate.setHours(0, 0, 0, 0);
    currentDate.setHours(0, 0, 0, 0);
    return eventDate < currentDate;
  };

  // Check if event is "Not Dealt" (active but past date)
  const isNotDealtEvent = (event) => {
    return event && event.active && isDatePast(event.eventDate) && !event.completed && !event.cancelled;
  };

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await api.get(`/api/events/eventdetails/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setEvent(response.data.event);
        //console.log('event Guests',response.data.guests)
        setGuests(response.data.event.Guests || response.data.guests || []);

       // console.log('event guests',response.data.guests)
        setHasAccess(true);
      } catch (error) {
          if(error.response && error.response.status === 403){
            setHasAccess(false);
          }
        //console.error('Error fetching event:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id,navigate]);

  //  Handle redirect cleanly before rendering page content
  useEffect(() => {
    if (hasAccess === false) {
      navigate("/403", { replace: true });
    }
  }, [hasAccess, navigate]);

  //update the page title to be the event Name
  useEffect(() => {
    if (event && event.eventName) {
      document.title = `${event.eventName}`;
    }});

  // Fetch scan permissions and tenants
  const fetchScanPermissions = async () => {
    try {
      setLoadingPermissions(true);
      const token = localStorage.getItem('token');
      const response = await api.get(`/api/events/${id}/scan-permissions`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setScanners(response.data.scanners || []);
      
      // Also fetch all available tenants
      const tenantsResponse = await api.get('/api/users/tenants', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setTenants(tenantsResponse.data.tenants || []);
      
      // Filter out tenants who are already scanners
      const scannerIds = response.data.scanners.map(scanner => scanner.tenant_id);
      const available = tenantsResponse.data.tenants.filter(tenant => 
        !scannerIds.includes(tenant.id)
      );
      setAvailableTenants(available);
      
    } catch {
      //console.error('Error fetching scan permissions:', error);
      alert('Failed to load scanner permissions');
    } finally {
      setLoadingPermissions(false);
    }
  };

  // Open permission management modal
  const _openPermissionModal = async () => {
    setShowPermissionModal(true);
    await fetchScanPermissions();
  };

  // Update guest status for call actions
  const updateCallStatus = async (guestId, field, value) => {
    try {
      const token = localStorage.getItem('token');
      const response=await api.put(
        `/api/events/${id}/guests/${guestId}/status`,
        { field, value },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      
      // Update local state
      setGuests(prevGuests => 
        prevGuests.map(guest => 
          guest.id === guestId 
            ? { ...guest, [field]: value }
            : guest
        )
      );
      const message= response.data.message || 'Call status updated successfully';
      toast.success(message);
      
    } catch (error) {
      const errormessage=error.response?.data?.message || 'Failed to update call status';
      toast.error(errormessage);
    }
  };

  const resendInvitation = async (guest) => {
    try {
      setResendingGuestId(guest.id);
      const token = localStorage.getItem('token');
      const response = await api.post(
        `/api/invitations/resend/${guest.id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data?.guest) {
        setGuests((currentGuests) =>
          currentGuests.map((currentGuest) =>
            currentGuest.id === guest.id
              ? { ...currentGuest, ...response.data.guest }
              : currentGuest
          )
        );
      }

      toast.success(response.data?.message || `Invitation resent to ${guest.firstName || 'guest'}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to resend invitation');
    } finally {
      setResendingGuestId(null);
    }
  };

  const updateRsvpStatus = async (guest, status) => {
    if (updatingRsvp !== null || guest.rsvpStatus === status) return;

    setUpdatingRsvp({ guestId: guest.id, status });
    try {
      const response = await api.put(
        `/api/events/${id}/guests/${guest.id}/status`,
        { field: 'rsvpStatus', value: status }
      );
      setGuests((currentGuests) =>
        currentGuests.map((currentGuest) =>
          currentGuest.id === guest.id
            ? { ...currentGuest, ...response.data?.guest, rsvpStatus: status }
            : currentGuest
        )
      );
      toast.success(response.data?.message || `RSVP marked as ${status.toLowerCase()}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update RSVP status');
    } finally {
      setUpdatingRsvp(null);
    }
  };

  const downloadInvitationCard = async (guest) => {
    try {
      setDownloadingGuestId(guest.id);
      const token = localStorage.getItem('token');
      const response = await api.get(`/api/events/downloadcard/${guest.id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        responseType: 'blob'
      });

      const contentDisposition = response.headers['content-disposition'];
      const encodedFilename = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
      const plainFilename = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
      const fallbackName = `${guest.firstName || 'guest'}_${guest.lastName || guest.id}_invitation.png`;
      const filename = encodedFilename
        ? decodeURIComponent(encodedFilename)
        : plainFilename || fallbackName;
      const downloadUrl = URL.createObjectURL(response.data);
      const downloadLink = document.createElement('a');

      downloadLink.href = downloadUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to download invitation card');
    } finally {
      setDownloadingGuestId(null);
    }
  };

  // Cancel event function
  const cancelEvent = async () => {
    if (window.confirm('Are you sure you want to cancel this event? This action cannot be undone.')) {
      setUpdating(true);
      try {
        const token = localStorage.getItem('token');
        const response = await api.put(
          `/api/events/cancel/${id}`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );
        
        // Update the event state with cancelled status
        setEvent({ ...event, active: false, cancelled: true });
        toast.success(response.data.message);
      } catch (error) {
        const errormessage=error.response?.data?.message || 'Failed to cancel event';
        toast.error(errormessage);
      } finally {
        setUpdating(false);
      }
    }
  };

  const normalizedGuestSearch = guestSearch.trim().toLowerCase();
  const filteredGuests = guests.filter((guest) => {
    if (!normalizedGuestSearch) return true;

    return [guest.firstName, guest.lastName, guest.phone].some((value) =>
      String(value || '').toLowerCase().includes(normalizedGuestSearch)
    );
  });

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentGuests = filteredGuests.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredGuests.length / itemsPerPage);

  // Change page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Previous page
  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // Next page
  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Get page numbers to display (max 6 at a time)
  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 6;
    
    if (totalPages <= maxVisiblePages) {
      // If total pages is less than max visible, show all
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      // Always include first page
      pageNumbers.push(1);
      
      let startPage = Math.max(2, currentPage - 2);
      let endPage = Math.min(totalPages - 1, currentPage + 2);
      
      // Adjust if we're near the beginning
      if (currentPage <= 3) {
        endPage = Math.min(totalPages - 1, maxVisiblePages - 1);
      }
      
      // Adjust if we're near the end
      if (currentPage >= totalPages - 2) {
        startPage = Math.max(2, totalPages - (maxVisiblePages - 2));
      }
      
      // Add ellipsis after first page if needed
      if (startPage > 2) {
        pageNumbers.push('...');
      }
      
      // Add middle pages
      for (let i = startPage; i <= endPage; i++) {
        pageNumbers.push(i);
      }
      
      // Add ellipsis before last page if needed
      if (endPage < totalPages - 1) {
        pageNumbers.push('...');
      }
      
      // Always include last page
      pageNumbers.push(totalPages);
    }
    
    return pageNumbers;
  };

  const deleteEvent = async () => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        const token = localStorage.getItem('token');
        const response=await api.delete(`/api/events/delete/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        
   toast.success(response.data.message);
setTimeout(() => {
  navigate('/events');
}, 1500);

      } catch (error) {
        let errormessage;
        if(error.response && error.response.data && error.response.data.message){
         errormessage=error.response.data.message;
        }
        else{
          errormessage='Uknown Error Occured';
        }
        toast.error(errormessage)
      }
    }
  };

  const markAsCompleted = async () => {
    if (window.confirm('Are you sure you want to mark this event as completed?')) {
      setUpdating(true);
      try {
        const token = localStorage.getItem('token');
        const response = await api.put(
          `/api/events/complete/${id}`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );
        
        // Update the event state with the completed status
        setEvent({ ...event, active: false });
        const responsemessage=response.data.message || 'Event marked as completed successfully';
        toast.success(responsemessage);
      } catch (error) {
        const errormessage=error.response?.data?.message || 'Failed to mark event as completed';
        toast.error(errormessage);
      } finally {
        setUpdating(false);
      }
    }
  };

  // Render channel status icons for SMS/WhatsApp
  const renderChannelStatus = (smsSent, whatsappSent) => {
    // If both failed
    if (!smsSent && !whatsappSent) {
      return (
        <div className="flex items-center space-x-1" title="Not sent">
          <span className="text-red-500 text-sm">✗</span>
          <span className="text-xs text-gray-500">Not sent</span>
        </div>
      );
    }
    
    // If both succeeded (shouldn't normally happen, but just in case)
    if (smsSent && whatsappSent) {
      return (
        <div className="flex items-center space-x-2" title="Sent via both SMS and WhatsApp">
          <span className="text-green-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </span>
          <span className="text-green-600 text-xs font-medium">Both</span>
        </div>
      );
    }
    
    // If sent via WhatsApp only
    if (whatsappSent) {
      return (
        <div className="flex items-center space-x-1" title="Sent via WhatsApp">
          <span className="text-green-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.126.549 4.125 1.517 5.874L0 24l6.335-1.652A11.96 11.96 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm6.958 17.148c-.152.423-.864.773-1.44.824-.364.032-.828.058-2.438-.558-2.039-.77-3.367-2.668-3.467-2.79-.1-.12-.792-1.058-.792-2.02 0-.962.49-1.433.668-1.634.178-.2.389-.25.518-.25h.422c.13 0 .259-.003.37.018.112.02.258.108.367.316.11.208.374.724.407.78.033.057.066.133.016.208-.05.074-.074.133-.148.208-.074.074-.148.162-.211.208-.064.045-.133.1-.057.198.074.099.333.424.715.686.494.344.894.45 1.008.502.114.052.182.033.25-.05.067-.083.287-.358.357-.481.07-.123.139-.103.25-.062.11.04.704.332 1.05.493.347.162.574.243.658.374.084.13.084.755-.068 1.178z"/>
            </svg>
          </span>
          <span className="text-green-600 text-xs font-medium">WhatsApp</span>
        </div>
      );
    }
    
    // If sent via SMS only (default fallback)
    return (
      <div className="flex items-center space-x-1" title="Sent via SMS">
        <span className="text-blue-500">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
          </svg>
        </span>
        <span className="text-blue-600 text-xs font-medium">SMS</span>
      </div>
    );
  };

  // Render RSVP status
  const renderRSVPStatus = (guest) => {
    const status = guest.rsvpStatus || 'Pending';
    const getStatusStyles = () => {
      switch (status.toLowerCase()) {
        case 'accepted':
          return 'bg-green-100 text-green-800';
        case 'declined':
          return 'bg-red-100 text-red-800';
        case 'pending':
          return 'bg-yellow-100 text-yellow-800';
        default:
          return 'bg-gray-100 text-gray-800';
      }
    };

    return (
      <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusStyles()}`}>
        {status}
      </span>
    );
  };

  const renderGuestChannel = (guest) => (
    <span className="px-1.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
      {guest.channel || 'N/A'}
    </span>
  );

  const renderGuestStatus = (guest) => {
    const status = guest.status || 'N/A';
    const normalizedStatus = status.toLowerCase();
    const statusStyles =
      normalizedStatus === 'delivered' || normalizedStatus === 'sent'
        ? 'bg-green-100 text-green-800'
        : normalizedStatus === 'failed' || normalizedStatus === 'undelivered'
          ? 'bg-red-100 text-red-800'
          : normalizedStatus === 'pending' || normalizedStatus === 'queued'
            ? 'bg-yellow-100 text-yellow-800'
            : 'bg-gray-100 text-gray-800';

    return (
      <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${statusStyles}`}>
        {status}
      </span>
    );
  };

  // Render action buttons for calls - HIDDEN for Not Dealt events
  const renderCallActionButtons = (guest, field) => {
    // Don't show call buttons for Not Dealt events
    if (isNotDealtEvent(event)) {
      const currentStatus = guest[field] || 'Not Called';
      return (
        <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${
          currentStatus === 'Reachable' ? 'bg-green-100 text-green-800' :
          currentStatus === 'Not Reachable' ? 'bg-red-100 text-red-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {currentStatus}
        </span>
      );
    }

    const currentStatus = guest[field] || 'Not Called';
    
    return (
      <div className="flex flex-col space-y-1">
        <div className="flex space-x-1">
          <button
            onClick={() => updateCallStatus(guest.id, field, 'Reachable')}
            className={`px-1.5 py-0.5 text-xs rounded ${
              currentStatus === 'Reachable' 
                ? 'bg-green-600 text-white' 
                : 'bg-green-100 text-green-800 hover:bg-green-200'
            }`}
          >
            ✓ Reachable
          </button>
          <button
            onClick={() => updateCallStatus(guest.id, field, 'Not Reachable')}
            className={`px-1.5 py-0.5 text-xs rounded ${
              currentStatus === 'Not Reachable' 
                ? 'bg-red-600 text-white' 
                : 'bg-red-100 text-red-800 hover:bg-red-200'
            }`}
          >
            ✗ Not Reachable
          </button>
        </div>
        <span className="text-xs text-gray-500 text-center">
          {currentStatus === 'Not Called' ? 'Not Called' : currentStatus}
        </span>
      </div>
    );
  };

  // Render status columns based on package
  const renderStatusColumns = () => {
    const packageName = event?.packagename || 'Basic';
    
    switch (packageName) {
      case 'Basic':
        return (
          <>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">RSVP Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Channel</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Status</th>
          </>
        );
      
      case 'Standard':
        return (
          <>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">RSVP Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Channel</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Call Status</th>
          </>
        );
      
      case 'Pro':
        return (
          <>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">RSVP Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Channel</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Reminder 1</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Call Status</th>
          </>
        );
      
      case 'Elite':
        return (
          <>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">RSVP Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Channel</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Reminder 1</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Reminder 2</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Call Status</th>
          </>
        );
      
      default:
        return (
          <>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">RSVP Status</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Channel</th>
            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Status</th>
          </>
        );
    }
  };

  // Render status cells based on package
  const renderStatusCells = (guest) => {
    const packageName = event?.packagename || 'Basic';
    
    // Note: Assuming the backend will provide these fields:
    // smsSent -> invitationSmsSent, invitationWhatsappSent
    // Remainder1Sent -> reminder1SmsSent, reminder1WhatsappSent
    // Remainder2Sent -> reminder2SmsSent, reminder2WhatsappSent
    
    switch (packageName) {
      case 'Basic':
        return (
          <>
            <td className="py-2 px-2">
              {renderRSVPStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestChannel(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestStatus(guest)}
            </td>
          </>
        );
      
      case 'Standard':
        return (
          <>
            <td className="py-2 px-2">
              {renderRSVPStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestChannel(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderCallActionButtons(guest, 'callStatus')}
            </td>
          </>
        );
      
      case 'Pro':
        return (
          <>
            <td className="py-2 px-2">
              {renderRSVPStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestChannel(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderChannelStatus(
                guest.reminder1SmsSent || guest.Remainder1Sent,
                guest.reminder1WhatsappSent
              )}
            </td>
            <td className="py-2 px-2">
              {renderCallActionButtons(guest, 'callStatus')}
            </td>
          </>
        );
      
      case 'Elite':
        return (
          <>
            <td className="py-2 px-2">
              {renderRSVPStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestChannel(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderChannelStatus(
                guest.reminder1SmsSent || guest.Remainder1Sent,
                guest.reminder1WhatsappSent
              )}
            </td>
            <td className="py-2 px-2">
              {renderChannelStatus(
                guest.reminder2SmsSent || guest.Remainder2Sent,
                guest.reminder2WhatsappSent
              )}
            </td>
            <td className="py-2 px-2">
              {renderCallActionButtons(guest, 'callStatus')}
            </td>
          </>
        );
      
      default:
        return (
          <>
            <td className="py-2 px-2">
              {renderRSVPStatus(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestChannel(guest)}
            </td>
            <td className="py-2 px-2">
              {renderGuestStatus(guest)}
            </td>
          </>
        );
    }
  };

  const getEventStatusLabel = () => {
    if (event.cancelled) return "Cancelled";
    if (isEventNotDealt) return "Not Dealt";
    return event.active ? "Upcoming" : "Completed";
  };

  const getChannelStatusLabel = (smsSent, whatsappSent) => {
    if (smsSent && whatsappSent) return "SMS and WhatsApp";
    if (whatsappSent) return "WhatsApp";
    if (smsSent) return "SMS";
    return "Not Sent";
  };

  const getCallStatusLabel = (guest) => guest.callStatus || "Not Called";

  const getPdfStatusColumns = () => {
    const packageName = event?.packagename || "Basic";

    switch (packageName) {
      case "Basic":
        return ["RSVP Status", "Channel", "Status"];
      case "Standard":
        return ["RSVP Status", "Channel", "Status", "Call Status"];
      case "Pro":
        return ["RSVP Status", "Channel", "Status", "Reminder 1", "Call Status"];
      case "Elite":
        return [
          "RSVP Status",
          "Channel",
          "Status",
          "Reminder 1",
          "Reminder 2",
          "Call Status",
        ];
      default:
        return ["RSVP Status", "Channel", "Status"];
    }
  };

  const getPdfStatusValues = (guest) => {
    const packageName = event?.packagename || "Basic";
    const channel = guest.channel || "N/A";
    const deliveryStatus = guest.status || "N/A";
    const reminder1Status = getChannelStatusLabel(
      guest.reminder1SmsSent || guest.Remainder1Sent,
      guest.reminder1WhatsappSent
    );
    const reminder2Status = getChannelStatusLabel(
      guest.reminder2SmsSent || guest.Remainder2Sent,
      guest.reminder2WhatsappSent
    );
    const rsvpStatus = guest.rsvpStatus || "Pending";

    switch (packageName) {
      case "Basic":
        return [rsvpStatus, channel, deliveryStatus];
      case "Standard":
        return [rsvpStatus, channel, deliveryStatus, getCallStatusLabel(guest)];
      case "Pro":
        return [rsvpStatus, channel, deliveryStatus, reminder1Status, getCallStatusLabel(guest)];
      case "Elite":
        return [
          rsvpStatus,
          channel,
          deliveryStatus,
          reminder1Status,
          reminder2Status,
          getCallStatusLabel(guest),
        ];
      default:
        return [rsvpStatus, channel, deliveryStatus];
    }
  };

  const handleExportPdf = () => {
    if (guests.length === 0) {
      toast.error("There are no guests to export");
      return;
    }

    const sortedGuests = [...guests].sort((firstGuest, secondGuest) => {
      const firstNameComparison = String(firstGuest.firstName || "").localeCompare(
        String(secondGuest.firstName || ""),
        undefined,
        { sensitivity: "base" }
      );

      if (firstNameComparison !== 0) return firstNameComparison;

      return String(firstGuest.lastName || "").localeCompare(
        String(secondGuest.lastName || ""),
        undefined,
        { sensitivity: "base" }
      );
    });
    const singleInvitationCount = guests.filter(
      (guest) => String(guest.type || "").trim().toLowerCase() === "single"
    ).length;
    const doubleInvitationCount = guests.filter(
      (guest) => String(guest.type || "").trim().toLowerCase() === "double"
    ).length;
    const totalGuestCount = singleInvitationCount + doubleInvitationCount * 2;

    const generatedAt = new Date().toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const eventDate = event.eventDate
      ? new Date(event.eventDate).toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "-";
    const acceptedCount = guests.filter(
      (guest) => String(guest.rsvpStatus || "").toLowerCase() === "accepted"
    ).length;
    const declinedCount = guests.filter(
      (guest) => String(guest.rsvpStatus || "").toLowerCase() === "declined"
    ).length;
    const pendingCount = guests.filter(
      (guest) =>
        !guest.rsvpStatus ||
        String(guest.rsvpStatus || "").toLowerCase() === "pending"
    ).length;
    const statusColumns = getPdfStatusColumns();
    const statusHeaders = statusColumns
      .map((column) => `<th>${escapeHtml(column)}</th>`)
      .join("");
    const rows = sortedGuests
      .map((guest, index) => {
        const statusCells = getPdfStatusValues(guest)
          .map((value) => `<td>${escapeHtml(value || "-")}</td>`)
          .join("");

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(guest.firstName || "N/A")}</td>
            <td>${escapeHtml(guest.lastName || "N/A")}</td>
            <td>${escapeHtml(guest.phone || "N/A")}</td>
            <td>${escapeHtml(guest.guestCode || "N/A")}</td>
            <td>${escapeHtml(guest.type || "N/A")}</td>
            ${statusCells}
          </tr>
        `;
      })
      .join("");
    const reportWindow = window.open("", "_blank", "width=1100,height=800");

    if (!reportWindow) {
      toast.error("Please allow pop-ups to export the PDF");
      return;
    }

    reportWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${escapeHtml(event.eventName)} - Event Guest Report</title>
          <style>
            @page { size: A4 landscape; margin: 14mm; }
            * { box-sizing: border-box; }
            body {
              color: #111827;
              font-family: Arial, sans-serif;
              margin: 0;
            }
            .header {
              align-items: center;
              border-bottom: 2px solid #d1d5db;
              display: flex;
              gap: 14px;
              justify-content: space-between;
              margin-bottom: 18px;
              padding-bottom: 12px;
            }
            .brand {
              align-items: center;
              display: flex;
              gap: 12px;
            }
            .brand-logo {
              height: 48px;
              object-fit: contain;
              width: 48px;
            }
            .brand-name {
              font-size: 18px;
              font-weight: 700;
              letter-spacing: 0;
            }
            .brand-product {
              color: #4b5563;
              font-size: 12px;
              margin-top: 2px;
            }
            .brand-contact {
              color: #6b7280;
              font-size: 10px;
              line-height: 1.5;
              margin-top: 4px;
            }
            .report-title {
              text-align: right;
            }
            h1 {
              font-size: 22px;
              margin: 0 0 6px;
            }
            .meta {
              color: #4b5563;
              font-size: 12px;
              line-height: 1.6;
            }
            .details {
              border: 1px solid #d1d5db;
              border-radius: 8px;
              display: grid;
              gap: 8px;
              grid-template-columns: repeat(4, 1fr);
              margin-bottom: 14px;
              padding: 10px;
            }
            .detail-label {
              color: #6b7280;
              font-size: 10px;
              margin-bottom: 3px;
              text-transform: uppercase;
            }
            .detail-value {
              font-size: 12px;
              font-weight: 600;
            }
            .summary {
              display: grid;
              gap: 10px;
              grid-template-columns: repeat(3, 1fr);
              margin-bottom: 18px;
            }
            .summary-card {
              border: 1px solid #d1d5db;
              border-radius: 8px;
              padding: 10px;
            }
            .summary-label {
              color: #6b7280;
              font-size: 11px;
              margin-bottom: 4px;
            }
            .summary-value {
              font-size: 20px;
              font-weight: 700;
            }
            table {
              border-collapse: collapse;
              font-size: 10px;
              width: 100%;
            }
            th, td {
              border: 1px solid #d1d5db;
              padding: 6px;
              text-align: left;
              vertical-align: top;
            }
            th {
              background: #f3f4f6;
              color: #374151;
              font-size: 9px;
              text-transform: uppercase;
            }
            tr:nth-child(even) td { background: #f9fafb; }
            .footer {
              align-items: center;
              border-top: 1px solid #d1d5db;
              color: #4b5563;
              display: flex;
              gap: 10px;
              justify-content: space-between;
              margin-top: 18px;
              padding-top: 10px;
            }
            .footer-brand {
              align-items: center;
              display: flex;
              gap: 8px;
            }
            .footer-logo {
              height: 24px;
              object-fit: contain;
              width: 24px;
            }
            .footer-text {
              font-size: 11px;
              font-weight: 600;
            }
            .footer-contact {
              color: #6b7280;
              font-size: 10px;
              margin-top: 2px;
            }
            .footer-note {
              color: #6b7280;
              font-size: 10px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand">
              <img class="brand-logo" src="/mashikutechlogo.png" alt="MashikuTech logo" />
              <div>
                <div class="brand-name">MashikuTech</div>
                <div class="brand-product">Event Management Solution</div>
                <div class="brand-contact">
                  Phone: 0626779507<br />
                  Email: mashikuallen@gmail.com<br />
                  Location: Dar es Salaam, Tanzania
                </div>
              </div>
            </div>
            <div class="report-title">
              <h1>Event Guest Report</h1>
              <div class="meta">
                <div><strong>Event:</strong> ${escapeHtml(event.eventName)}</div>
                <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
                <div><strong>Records:</strong> ${guests.length}</div>
              </div>
            </div>
          </div>

          <div class="details">
            <div>
              <div class="detail-label">Date</div>
              <div class="detail-value">${escapeHtml(eventDate)}</div>
            </div>
            <div>
              <div class="detail-label">Time</div>
              <div class="detail-value">${escapeHtml(event.eventTime || "-")}</div>
            </div>
            <div>
              <div class="detail-label">Location</div>
              <div class="detail-value">${escapeHtml(event.location || "-")}</div>
            </div>
            <div>
              <div class="detail-label">Package</div>
              <div class="detail-value">${escapeHtml(event.packagename || "-")}</div>
            </div>
            <div>
              <div class="detail-label">Category</div>
              <div class="detail-value">${escapeHtml(event.category || "-")}</div>
            </div>
            <div>
              <div class="detail-label">Status</div>
              <div class="detail-value">${escapeHtml(getEventStatusLabel())}</div>
            </div>
          </div>

          <div class="summary">
            <div class="summary-card">
              <div class="summary-label">Total Guests</div>
              <div class="summary-value">${totalGuestCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-label">Single Invitations</div>
              <div class="summary-value">${singleInvitationCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-label">Double Invitations</div>
              <div class="summary-value">${doubleInvitationCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-label">Accepted</div>
              <div class="summary-value">${acceptedCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-label">Declined</div>
              <div class="summary-value">${declinedCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-label">Pending</div>
              <div class="summary-value">${pendingCount}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>First Name</th>
                <th>Last Name</th>
                <th>Phone</th>
                <th>Guest Code</th>
                <th>Type</th>
                ${statusHeaders}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>

          <div class="footer">
            <div class="footer-brand">
              <img class="footer-logo" src="/mashikutechlogo.png" alt="MashikuTech logo" />
              <div>
                <div class="footer-text">Powered by Mashiku-Tech — where technology meets celebration.</div>
                <div class="footer-contact">Phone: 0626779507 | Email: mashikuallen@gmail.com | Location: Dar es Salaam, Tanzania</div>
              </div>
            </div>
            <div class="footer-note">Event guest report</div>
          </div>

          <script>
            window.onload = function () {
              setTimeout(function () {
                window.print();
              }, 250);
            };
          </script>
        </body>
      </html>
    `);
    reportWindow.document.close();
  };

  if (loading || hasAccess === null) {
    return (
     <Layout>
          <div className="min-h-screen bg-gray-50 p-4 md:p-6 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading Events Data....</p>
            </div>
          </div>
        </Layout>
    );
  }

  if (!hasAccess) {
    return null; // Nothing renders before navigation
  }

  if (!event) {
    return (
      <Layout>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Event Not Found</h2>
            <Link to="/events" className="text-blue-600 hover:text-blue-800">
              Back to Events
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const pageNumbers = getPageNumbers();
  const isEventNotDealt = isNotDealtEvent(event);

  return (
    <Layout breadcrumbLabel={event.eventName}>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-6 px-3 md:px-6">
        <ToastContainer position="top-right" autoClose={3000} />
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-4 flex justify-between items-center">
            <Link 
              to="/events" 
              className="flex items-center text-blue-600 hover:text-blue-800 text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
              Back to Events
            </Link>
            
            {/* Action Buttons - Responsive */}
            <div className="flex flex-wrap gap-2 justify-end">
              {/* Package Badge */}
              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                event.packagename === 'Basic' ? 'bg-gray-100 text-gray-800' :
                event.packagename=== 'Standard' ? 'bg-blue-100 text-blue-800' :
                event.packagename === 'Pro' ? 'bg-purple-100 text-purple-800' :
                event.packagename === 'Elite' ? 'bg-yellow-100 text-yellow-800' :
                'bg-orange-100 text-orange-800'
              }`}>
                {event.packagename}
              </span>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={guests.length === 0}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-1.5 px-3 rounded text-sm transition duration-300 flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={16} className="mr-1" />
                Export PDF
              </button>

              {/* Not Dealt Notice */}
              {isEventNotDealt && (
                <span className="px-2 py-1 rounded text-xs font-semibold bg-orange-100 text-orange-800">
                  Not Dealt
                </span>
              )}

              {/* Manage Scanners Button - HIDDEN for Not Dealt events */}
              {!isEventNotDealt && event.active && canManageScanners ? (
                <Link
                  to={`/events/${id}/scan-permissions`}
                  className="bg-orange-600 hover:bg-orange-700 text-white font-medium py-1.5 px-3 rounded text-sm transition duration-300 flex items-center"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Manage Scanners
                </Link>
              ) : !isEventNotDealt && (
                <button
                  disabled
                  className="bg-gray-400 text-white font-medium py-1.5 px-3 rounded text-sm flex items-center cursor-not-allowed opacity-70"
                  title={
                    !event.active
                      ? "You can't manage scanners for a past event"
                      : "You don't have permission to manage scanners"
                  }
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Manage Scanners
                </button>
              )}

              {/* View Report Button - HIDDEN for Not Dealt events */}
              {!isEventNotDealt && !event.cancelled && canViewReports ? (
                <Link
                  to={`/events/reports/${id}`}
                  className="bg-green-600 hover:bg-green-700 text-white font-medium py-1.5 px-3 rounded text-sm transition duration-300 flex items-center"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 0l-2 2a1 1 0 101.414 1.414L8 10.414l1.293 1.293a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  View Report
                </Link>
              ) : !isEventNotDealt && (
                <button
                  disabled
                  className="bg-gray-400 text-white font-medium py-1.5 px-3 rounded text-sm flex items-center cursor-not-allowed opacity-70"
                  title={
                    event.cancelled
                      ? "You can't view reports for a cancelled event"
                      : "You don't have permission to view reports"
                  }
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 0l-2 2a1 1 0 101.414 1.414L8 10.414l1.293 1.293a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  View Report
                </button>
              )}

              {/* Cancel and Complete Buttons - HIDDEN for Not Dealt events */}
              {!isEventNotDealt && event.active && !event.cancelled && (
                <>
                  {/* Cancel Event Button */}
                  {canCancelEvent ? (
                    <button
                      onClick={cancelEvent}
                      disabled={updating}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-1.5 px-3 rounded text-sm transition duration-300 flex items-center disabled:opacity-50"
                    >
                      {updating ? (
                        <>
                          <svg
                            className="animate-spin -ml-1 mr-1 h-3 w-3 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                          </svg>
                          Cancelling...
                        </>
                      ) : (
                        <>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 mr-1"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Cancel
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      disabled
                      title="You do not have permission to cancel events"
                      className="bg-gray-400 text-white font-medium py-1.5 px-3 rounded text-sm flex items-center cursor-not-allowed opacity-70"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Cancel
                    </button>
                  )}

                  {/* Mark as Completed Button */}
                  {canMarkEventAsCompleted ? (
                    <button
                      onClick={markAsCompleted}
                      disabled={updating}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-1.5 px-3 rounded text-sm transition duration-300 flex items-center disabled:opacity-50"
                    >
                      {updating ? (
                        <>
                          <svg
                            className="animate-spin -ml-1 mr-1 h-3 w-3 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                          </svg>
                          Marking...
                        </>
                      ) : (
                        <>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 mr-1"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Complete
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      disabled
                      title="You do not have permission to mark events as completed"
                      className="bg-gray-400 text-white font-medium py-1.5 px-3 rounded text-sm flex items-center cursor-not-allowed opacity-70"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Complete
                    </button>
                  )}
                </>
              )}

              {/* Edit Event Button - HIDDEN for Not Dealt events */}
              {!isEventNotDealt && canEditEvent && event.active ? (
                <Link
                  to={`/editevents/${id}/edit`}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-1.5 px-3 rounded text-sm transition duration-300 flex items-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.380-8.379-2.83-2.828z" />
                  </svg>
                  Edit
                </Link>
              ) : !isEventNotDealt && (
                <button
                  disabled
                  className="bg-gray-400 text-white font-medium py-1.5 px-3 rounded text-sm flex items-center cursor-not-allowed opacity-70"
                  title={
                    !canEditEvent
                      ? "You do not have permission to edit events"
                      : "This event is no longer active"
                  }
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.380-8.379-2.83-2.828z" />
                  </svg>
                  Edit
                </button>
              )}

              {/* Delete Event Button - ALWAYS VISIBLE */}
              {canDeleteEvent && (
                <button
                  onClick={deleteEvent}
                  className="bg-red-600 hover:bg-red-700 text-white font-medium py-1.5 px-3 rounded text-sm transition duration-300 flex items-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  Delete
                </button>
              )}
            </div>
          </div>

          {/* Event Card */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-4 md:p-6">
              {/* Not Dealt Event Notice */}
              {isEventNotDealt && (
                <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded">
                  <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-orange-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <h3 className="text-sm font-semibold text-orange-800">Event Not Dealt</h3>
                      <p className="text-orange-700 text-sm">This event was scheduled for the past but wasn't completed or cancelled. Limited actions are available.</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-start mb-4">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-800">{event.eventName}</h1>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  event.cancelled ? 'bg-red-100 text-red-800' : 
                  isEventNotDealt ? 'bg-orange-100 text-orange-800' :
                  event.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {event.cancelled ? 'Cancelled' : 
                   isEventNotDealt ? 'Not Dealt' :
                   event.active ? 'Upcoming' : 'Completed'}
                </span>
              </div>

              {/* Rest of the component remains the same */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-3">
                  <div className="flex items-center text-gray-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <p className="font-medium text-sm">Date</p>
                      <p className="text-sm">{new Date(event.eventDate).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}</p>
                    </div>
                  </div>

                  <div className="flex items-center text-gray-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <p className="font-medium text-sm">Time</p>
                      <p className="text-sm">{event.eventTime}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-gray-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <p className="font-medium text-sm">Location</p>
                      <p className="text-sm">{event.location}</p>
                    </div>
                  </div>

                  <div className="flex items-center text-gray-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                      <path fillRule="evenodd" d="M2 10a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4zm2 2h12v-2H4v2z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <p className="font-medium text-sm">Category</p>
                      <p className="text-sm capitalize">{event.category}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cancelled Event Notice */}
              {event.cancelled && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
                  <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <h3 className="text-sm font-semibold text-red-800">Event Cancelled</h3>
                      <p className="text-red-700 text-sm">This event has been cancelled and is no longer active.</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mb-4">
                <h3 className="text-md font-semibold text-gray-800 mb-2">Description</h3>
                <p className="text-gray-700 bg-gray-50 p-3 rounded text-sm">{event.description}</p>
              </div>

              <div>
                <h3 className="text-md font-semibold text-gray-800 mb-3">Guest List ({event.totalGuests} guests)</h3>
                {guests.length > 0 ? (
                  <>
                    <div className="mb-3">
                      <label htmlFor="guest-search" className="mb-1 block text-sm font-medium text-gray-700">
                        Search guests
                      </label>
                      <div className="relative max-w-md">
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
                          id="guest-search"
                          type="search"
                          value={guestSearch}
                          onChange={(event) => {
                            setGuestSearch(event.target.value);
                            setCurrentPage(1);
                          }}
                          placeholder="First name, last name, or phone number"
                          className="w-full rounded border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded p-3 overflow-x-auto">
                      <table className="w-full min-w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">S/N</th>
                            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">First Name</th>
                            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Last Name</th>
                            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Phone Number</th>
                            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Guest Code</th>
                            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Type</th>
                            {renderStatusColumns()}
                            <th className="text-left py-1 px-2 text-gray-700 font-medium text-sm">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {currentGuests.map((guest, index) => (
                            <tr key={guest.id} className="border-b border-gray-100 hover:bg-gray-100">
                              <td className="py-2 px-2 text-gray-700 text-sm">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                              <td className="py-2 px-2 text-gray-700 text-sm">{guest.firstName || 'N/A'}</td>
                              <td className="py-2 px-2 text-gray-700 text-sm">{guest.lastName || 'N/A'}</td>
                              <td className="py-2 px-2 text-gray-700 text-sm">{guest.phone || 'N/A'}</td>
                              <td className="py-2 px-2 text-gray-700 text-sm">{guest.guestCode || 'N/A'}</td>
                              <td className="py-2 px-2 text-gray-700 text-sm capitalize">{guest.type || 'N/A'}</td>
                              {renderStatusCells(guest)}
                              <td className="py-2 px-2">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => resendInvitation(guest)}
                                    disabled={resendingGuestId !== null}
                                    title="Resend invitation"
                                    aria-label={`Resend invitation to ${guest.firstName || 'guest'}`}
                                    className="rounded p-1.5 text-blue-600 transition hover:bg-blue-100 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {resendingGuestId === guest.id ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateRsvpStatus(guest, 'Accepted')}
                                    disabled={updatingRsvp !== null || guest.rsvpStatus === 'Accepted'}
                                    title="Mark RSVP as accepted"
                                    aria-label={`Mark ${guest.firstName || 'guest'} as accepted`}
                                    aria-pressed={guest.rsvpStatus === 'Accepted'}
                                    className={`rounded p-1.5 transition disabled:cursor-not-allowed ${guest.rsvpStatus === 'Accepted' ? 'bg-green-600 text-white' : 'text-green-700 hover:bg-green-100'} ${updatingRsvp !== null && updatingRsvp.guestId !== guest.id ? 'opacity-50' : ''}`}
                                  >
                                    {updatingRsvp?.guestId === guest.id && updatingRsvp.status === 'Accepted' ? <LoaderCircle size={18} className="animate-spin" /> : <Check size={18} />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateRsvpStatus(guest, 'Declined')}
                                    disabled={updatingRsvp !== null || guest.rsvpStatus === 'Declined'}
                                    title="Mark RSVP as declined"
                                    aria-label={`Mark ${guest.firstName || 'guest'} as declined`}
                                    aria-pressed={guest.rsvpStatus === 'Declined'}
                                    className={`rounded p-1.5 transition disabled:cursor-not-allowed ${guest.rsvpStatus === 'Declined' ? 'bg-red-600 text-white' : 'text-red-700 hover:bg-red-100'} ${updatingRsvp !== null && updatingRsvp.guestId !== guest.id ? 'opacity-50' : ''}`}
                                  >
                                    {updatingRsvp?.guestId === guest.id && updatingRsvp.status === 'Declined' ? <LoaderCircle size={18} className="animate-spin" /> : <X size={18} />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => downloadInvitationCard(guest)}
                                    disabled={downloadingGuestId === guest.id}
                                    title="Download invitation card"
                                    aria-label={`Download invitation card for ${guest.firstName || 'guest'}`}
                                    className="rounded p-1.5 text-blue-600 transition hover:bg-blue-100 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Download
                                      size={18}
                                      className={downloadingGuestId === guest.id ? 'animate-pulse' : ''}
                                    />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredGuests.length === 0 && (
                            <tr>
                              <td colSpan="20" className="py-8 text-center text-sm text-gray-500">
                                No guests match “{guestSearch.trim()}”.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    
                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex flex-col sm:flex-row justify-between items-center mt-3 space-y-2 sm:space-y-0">
                        <div className="text-xs text-gray-700">
                          Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredGuests.length)} of {filteredGuests.length} Records
                        </div>
                        <div className="flex space-x-1">
                          <button
                            onClick={goToPreviousPage}
                            disabled={currentPage === 1}
                            className="px-2 py-1 rounded bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
                          >
                            Previous
                          </button>
                          
                          {pageNumbers.map((page, index) => (
                            page === '...' ? (
                              <span key={`ellipsis-${index}`} className="px-2 py-1 rounded border border-transparent text-xs">
                                ...
                              </span>
                            ) : (
                              <button
                                key={page}
                                onClick={() => paginate(page)}
                                className={`px-2 py-1 rounded text-xs ${currentPage === page ? 'bg-blue-600 text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                              >
                                {page}
                              </button>
                            )
                          ))}
                          
                          <button
                            onClick={goToNextPage}
                            disabled={currentPage === totalPages}
                            className="px-2 py-1 rounded bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-gray-500 bg-gray-50 p-3 rounded text-sm">No guests added yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scan Permissions Modal */}
      {showPermissionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800">Manage Scan Permissions</h2>
                <button
                  onClick={() => setShowPermissionModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {loadingPermissions ? (
                <div className="flex justify-center py-6">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <>
                 

               
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default EventDetails;
