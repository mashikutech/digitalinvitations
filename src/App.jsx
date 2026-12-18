import { clearSession } from "./utils/session";
import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { isTokenValid } from './utils/checktoken';
import { setLogoutHandler } from "./utils/axiosInterceptor";
import useInactivityLogout from "./hooks/InactivityLogout";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Login from './components/auth/Login';
import OwnerRoute from './components/auth/OwnerRoute';
import SubscriptionReminders from './components/pages/SubscriptionReminders';
import { SubscriptionPage, BillingAdmin } from './components/pages/Billing';
import EventPackages from './components/pages/EventPackages';
import Owners from './components/pages/Owners';
import Register from './components/auth/Register';
import ForgotPassword from './components/auth/ForgotPassword';
import ProtectedRoute from './components/auth/ProtectedRoutes';

import Home from './components/pages/Home';
import IncomingOrders from './components/pages/IncomingOrders';
import AllEvents from './components/pages/AllEvents';
import CreateEvent from './components/pages/CreateEvent';
import EventDetails from './components/pages/EventDetails';
import EditEvent from './components/pages/EventEdit';
import InvitationCardGenerator from './components/pages/InvitationCardGenerator';
import InvitationCardGeneratorForAddedGuests from './components/pages/InvitationCardGeneratorForAddedGuests';
import SendInvitations from './components/pages/SendInvitations';
import SendInvitationsForAddedGuests from './components/pages/SendInvitationsForAddedGuests';
import AddInvited from './components/pages/AddInvited';
import InvitationStatus from './components/pages/InvitationStatus';
import CardTemplates from './components/pages/CardTemplate';
import CreateTemplate from './components/pages/CreateTemplate';
import CheckInLogs from './components/pages/CheckInLogs';
import EventReports from './components/pages/EventReports';
import UserManagement from './components/pages/UserManagement';
import AddUser from './components/pages/AddUser';
import RolesAndPermissions from './components/pages/RolesAndPermissions';
import Logout from './components/pages/Logout';
import EditUsers from './components/pages/EditUsers';
import ScanPermissions from './components/pages/ScanPermission';
import NoPermissionsPage from './components/pages/NoPermissions';
import Layout from './components/layout/Layout';
import NotFound from './components/pages/NotFound';
import Forbidden from './components/pages/Forbidden';
import Unauthorized from './components/pages/Unauthorized';
import ResetPassword from './components/auth/ResetPassword';
import SendThankYouMessage from './components/pages/SendThankYouMessage';
import CreateContributionPage from './components/pages/CreateContributions';
import ContributionEventDetailsPage from './components/pages/ContributionsList';
import ContributionsPage from './components/pages/ContributionsEvents';

import ContributorsCardGenerator from './components/pages/ContributorsCardGenerator';

import SendContributionPage from './components/pages/SendContributionsCards';
import SendReminders from './components/pages/SendReminders';
import ContributionEventReminders from './components/pages/ContributionEventReminders';
import EventReminderGuestList from './components/pages/EventReminderGuestList';
import Messages from './components/pages/Messages';

import './App.css';

function AppWrapper() {
  return (
    <Router>
      <App />
       <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar
        />
    </Router>
  );
}

const publicPaths = ['/', '/login', '/forgot-password', '/reset-password'];

function handleLogout() {
  clearSession();
  window.location.replace('/login');
}

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const isPublic = publicPaths.includes(path);
  const authenticated = !isPublic && isTokenValid();

  useInactivityLogout({
    enabled: authenticated && path !== '/logout',
    onLogout: handleLogout,
  });

  useEffect(() => {
    if (!isPublic && !authenticated) {
      clearSession();
      navigate('/login', { replace: true });
    }
    setIsLoading(false);
  }, [isPublic, authenticated, navigate]);

  useEffect(() => {
    setLogoutHandler(handleLogout);
    return () => setLogoutHandler(null);
  }, []);

  if (isLoading) {
     return (
          <Layout>
            <div className="min-h-screen bg-gray-50 p-4 md:p-6 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading...</p>
              </div>
            </div>
          </Layout>
        );
  }

  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/subscription" element={<ProtectedRoute><SubscriptionPage /></ProtectedRoute>} />
        <Route path="/admin/subscriptions/reminders" element={<ProtectedRoute><OwnerRoute><SubscriptionReminders /></OwnerRoute></ProtectedRoute>} />
        <Route path="/admin/subscriptions" element={<ProtectedRoute><OwnerRoute><BillingAdmin /></OwnerRoute></ProtectedRoute>} />
        <Route path="/packages" element={<ProtectedRoute><EventPackages /></ProtectedRoute>} />
        <Route path="/owners" element={<ProtectedRoute><OwnerRoute><Owners /></OwnerRoute></ProtectedRoute>} />
        <Route path="/newcontract" element={<ProtectedRoute><OwnerRoute><Register /></OwnerRoute></ProtectedRoute>} />

        <Route path="/dashboard" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/orders/:orderId?" element={<ProtectedRoute><IncomingOrders /></ProtectedRoute>} />
        <Route path="/events" element={<ProtectedRoute><AllEvents /></ProtectedRoute>} />
        <Route path="/events/create" element={<ProtectedRoute><CreateEvent /></ProtectedRoute>} />
        <Route path="/viewevents/:id" element={<ProtectedRoute><EventDetails /></ProtectedRoute>} />
        <Route path="/editevents/:id/edit" element={<ProtectedRoute><EditEvent /></ProtectedRoute>} />

        <Route path="/invitations/generate" element={<ProtectedRoute><InvitationCardGenerator /></ProtectedRoute>} />
        <Route path="/invitations/generate-added" element={<ProtectedRoute><InvitationCardGeneratorForAddedGuests /></ProtectedRoute>} />
        <Route path="/invitations/send" element={<ProtectedRoute><SendInvitations /></ProtectedRoute>} />
        <Route path="/invitations/send-added" element={<ProtectedRoute><SendInvitationsForAddedGuests /></ProtectedRoute>} />
        <Route path="/invitations/add" element={<ProtectedRoute><AddInvited /></ProtectedRoute>} />
        <Route path="/invitations/status" element={<ProtectedRoute><InvitationStatus /></ProtectedRoute>} />
        <Route path="/messages" element={<ProtectedRoute><OwnerRoute><Messages /></OwnerRoute></ProtectedRoute>} />

        <Route path="/templates" element={<ProtectedRoute><CardTemplates /></ProtectedRoute>} />
        <Route path="/templates/create" element={<ProtectedRoute><CreateTemplate /></ProtectedRoute>} />

        <Route path="/qr/logs" element={<ProtectedRoute><CheckInLogs /></ProtectedRoute>} />
        <Route path="/events/reports/:id" element={<ProtectedRoute><EventReports /></ProtectedRoute>} />

        <Route path="/users" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
        <Route path="/users/add" element={<ProtectedRoute><AddUser /></ProtectedRoute>} />
        <Route path="/users/permissions/:userId" element={<ProtectedRoute><RolesAndPermissions /></ProtectedRoute>} />
        <Route path="/users/edit/:id" element={<ProtectedRoute><EditUsers /></ProtectedRoute>} />

         <Route path="/events/:id/scan-permissions" element={<ProtectedRoute><ScanPermissions /></ProtectedRoute>} />
        <Route path="/logout" element={<ProtectedRoute><Logout /></ProtectedRoute>} />
        <Route path="/xx" element={<ProtectedRoute><NoPermissionsPage /></ProtectedRoute>} />

        <Route path="*" element={<ProtectedRoute><NotFound /></ProtectedRoute>} />
        <Route path="/403" element={<ProtectedRoute><Forbidden /></ProtectedRoute>} />
        <Route path="/401" element={<ProtectedRoute><Unauthorized /></ProtectedRoute>} />

        {/* send thank you message */}
        <Route path="/invitations/thank-you" element={<ProtectedRoute><SendThankYouMessage /></ProtectedRoute>} />

        {/* create contribution event */}
        <Route path="/contributions/create" element={<ProtectedRoute><CreateContributionPage /></ProtectedRoute>} />

        {/* view contributions events */}
        <Route path="/contributions" element={<ProtectedRoute><ContributionsPage /></ProtectedRoute>} />

        {/* view contributors details */}
        <Route path="/contributions/:eventId" element={<ProtectedRoute><ContributionEventDetailsPage /></ProtectedRoute>} />

        {/* create contributors card */}
        <Route path="/contributions/generate" element={<ProtectedRoute><ContributorsCardGenerator /></ProtectedRoute>} />

        {/* send contributions */}
                <Route path="/contributions/send" element={<ProtectedRoute><SendContributionPage /></ProtectedRoute>} />

        {/* send contribution reminders */}
        <Route path="/contributions/send-reminders" element={<ProtectedRoute><SendReminders /></ProtectedRoute>} />
        <Route path="/reminders/send" element={<ProtectedRoute><SendReminders /></ProtectedRoute>} />

        {/* view contribution reminders */}
        <Route path="/contributions/view-reminders" element={<ProtectedRoute><ContributionEventReminders /></ProtectedRoute>} />
        <Route path="/contributions/view-reminders/:eventId/:reminderId" element={<ProtectedRoute><EventReminderGuestList /></ProtectedRoute>} />
        <Route path="/reminders/view" element={<ProtectedRoute><ContributionEventReminders /></ProtectedRoute>} />
        <Route path="/reminders/view/:eventId/:reminderId" element={<ProtectedRoute><EventReminderGuestList /></ProtectedRoute>} />

      </Routes>
    </div>
  );
}

export default AppWrapper;
