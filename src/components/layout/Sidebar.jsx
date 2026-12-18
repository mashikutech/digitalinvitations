import api from '../../utils/api';
import { Inbox } from 'lucide-react';
import useNavigationRoute from "./useNavigationRoute";
import { useState, useEffect, useRef } from "react";
import { logoUrl } from '../../utils/brand';
import { Link } from "react-router-dom";
import { usePermissions } from '../../context/PermissionContext';
import { hasPermission } from '../../utils/Permission';


import {
  LayoutDashboard,
  CalendarDays,
  Send,
  QrCode,
  Users,
  ChevronRight,
  HandCoins,
  BellRing,
  CreditCard,
  Package,
  Building2,
  MessageSquareText
} from "lucide-react";

const Sidebar = ({ isExpanded, setIsExpanded }) => {
  const { route } = useNavigationRoute();
  const [hoveredItem, setHoveredItem] = useState(null);
  const hoverTimer = useRef(null);

  function showItem(title, delay = 0) {
    clearTimeout(hoverTimer.current);
    if (delay) hoverTimer.current = setTimeout(() => setHoveredItem(title), delay);
    else setHoveredItem(title);
  }

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  //dealing with permissions
  const { permissions, isSystemOwner, canManagePackages, billing } = usePermissions();
  const canViewDashboard = hasPermission(permissions, 'dashboard_view');
  const canViewEvents = hasPermission(permissions, 'event_view');
  const canAddEvent = hasPermission(permissions, 'event_add');
  const canGenerateInvitations = hasPermission(permissions, 'invitation_generate');
  const canSendInvitations = hasPermission(permissions, 'invitation_send');
  const canViewQRCheckIn = hasPermission(permissions, 'scanninglogs_view');
  const canViewUsers = hasPermission(permissions, 'user_view');
  const canAddUser = hasPermission(permissions, 'user_add');
  

useEffect(() => {
  if (window.innerWidth < 768) { // Tailwind md breakpoint
    setIsExpanded(false);
  }
}, [setIsExpanded]);

  const [queue, setQueue] = useState(null);
  useEffect(() => {
    if (!canViewEvents || (billing && !['Active', 'Exempt'].includes(billing.status))) return;
    const controller = new AbortController();
    const refresh = () => api.get('/api/fulfillment/count', { signal: controller.signal })
      .then(({ data }) => setQueue(data)).catch(() => {});
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('fulfillment-change', refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener('fulfillment-change', refresh);
    };
  }, [canViewEvents, billing]);

  const menuItems = [
  // Dashboard
  ...(canViewDashboard ? [{
    title: "Dashboard",
    icon: <LayoutDashboard size={20} />,
    path: "/dashboard",
  }] : []),

  // Events
  ...(canViewEvents ? [{
    title: "Events",
    icon: <CalendarDays size={20} />,
    children: [
      { title: "All Invitations", path: "/events" },
      ...(canAddEvent ? [{ title: "Create Invitation", path: "/events/create" }] : []),
    ].filter(Boolean), // remove empty items
  }] : []),

  ...(canViewEvents && queue?.enabled ? [{
    title: 'Incoming orders', icon: <Inbox size={20} />, path: '/orders', count: queue.count,
  }] : []),

  ...(canManagePackages ? [{
    title: "Event packages",
    icon: <Package size={20} />,
    path: "/packages",
  }] : []),

  // Contributions
{
  title: "Contributions",
  icon: <HandCoins size={20} />,
  children: [
    { title: "All Contributions", path: "/contributions" },
    { title: "Create Contribution", path: "/contributions/create" },
    { title: "Generate Contribution Cards", path: "/contributions/generate" },
    { title: "Send Contribution", path: "/contributions/send" },
  ],
},

  
// Invitations
...((canGenerateInvitations || canSendInvitations) ? [{
  title: "Invitations",
  icon: <Send size={20} />,
  children: [
    ...(canGenerateInvitations ? [{ title: "Add Invited Guests", path: "/invitations/add" }] : []),
    ...(canGenerateInvitations ? [{ title: "Generate Invitations", path: "/invitations/generate" }] : []),
    ...(canGenerateInvitations ? [{ title: "Generate Invitations Added", path: "/invitations/generate-added" }] : []),
    ...(canSendInvitations ? [{ title: "Send Invitations", path: "/invitations/send" }] : []),
    ...(canSendInvitations ? [{ title: "Send Invitations Added", path: "/invitations/send-added" }] : []),
    { title: "Send Thank You Message", path: "/invitations/thank-you" }, // Add this new submenu
  ].filter(Boolean),
}] : []),

// Reminders
{
  title: "Reminders",
  icon: <BellRing size={20} />,
  children: [
    { title: "Send Reminders", path: "/reminders/send" },
    { title: "View Reminders", path: "/reminders/view" },
  ],
},

  ...(isSystemOwner ? [{
    title: "Messages",
    icon: <MessageSquareText size={20} />,
    path: "/messages",
  }] : []),

  // QR Check-in
  ...(canViewQRCheckIn ? [{
    title: "QR Check-in",
    icon: <QrCode size={20} />,
    children: [
      { title: "Check-in Logs", path: "/qr/logs" },
    ],
  }] : []),

  ...(isSystemOwner ? [{
    title: "Owners",
    icon: <Building2 size={20} />,
    path: "/owners",
  }] : []),

  ...(isSystemOwner || billing?.canPay ? [{
    title: isSystemOwner ? 'Subscriptions' : 'Subscription',
    icon: <CreditCard size={20} />,
    path: isSystemOwner ? '/admin/subscriptions' : '/subscription',
  }] : []),

  // Users
  ...((canViewUsers || canAddUser) ? [{
    title: "Users",
    icon: <Users size={20} />,
    children: [
      ...(canViewUsers ? [{ title: "All Users", path: "/users" }] : []),
      ...(canAddUser ? [{ title: "Add User", path: "/users/add" }] : []),
    ].filter(Boolean),
  }] : []),

].map(item => item.children?.length === 1
  ? { title: item.title, icon: item.icon, path: item.children[0].path }
  : item);


  // Prefer the exact destination, then the closest linked breadcrumb.
  const destinations = new Set(menuItems.flatMap(item =>
    item.children ? item.children.map(child => child.path) : [item.path]
  ));
  const activePath = [route.path, route.section?.path, route.parent?.path]
    .find(path => destinations.has(path));
  const current = path => path === activePath ? (path === route.path ? 'page' : 'location') : undefined;
  const submenuStyle = path => `block w-full px-4 py-2 text-left ${path === activePath
    ? 'bg-blue-600 font-semibold text-white'
    : 'hover:bg-gray-700 focus-visible:bg-gray-700'}`;

  return (
   <div
  className={`h-screen bg-gray-900 text-white transition-all duration-300 fixed md:relative top-0 left-0 z-20
    ${isExpanded 
      ? "w-64 translate-x-0" 
      : "w-15 md:w-15 md:translate-x-0 -translate-x-full"
    }`}
>

      <div className={`flex h-18 items-center ${isExpanded ? "justify-between px-4" : "justify-center"}`}>
        <button
          type="button"
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={isExpanded}
          title={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          onClick={() => { showItem(null); setIsExpanded(!isExpanded); }}
          className="group flex items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-white"
        >
          <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-white/20 group-hover:ring-white/60">
            <img
              src={logoUrl}
              alt=""
              className="size-full object-contain"
            />
          </span>
          {isExpanded && (
            <>
              <span className="flex flex-col">
                <span className="text-lg font-semibold leading-tight">MashikuTech</span>
                <span className="text-sm text-gray-300">eCards</span>
              </span>
              <ChevronRight aria-hidden="true" className="rotate-180 text-gray-400 group-hover:text-white" />
            </>
          )}
        </button>
      </div>

      <nav className="mt-6" aria-label="Main navigation">
        {menuItems.filter(item => !billing || ['Active', 'Exempt'].includes(billing.status) || item.path === '/subscription').map(item => {
          const open = hoveredItem === item.title;
          const content = (
            <>
              <span className="shrink-0">{item.icon}</span>
              {isExpanded && <span>{item.title}</span>}
              {item.count > 0 && <span className={isExpanded ? 'ml-auto rounded-full bg-amber-300 px-2 text-xs font-bold text-slate-900' : 'absolute right-1 top-0 rounded-full bg-amber-300 px-1 text-xs text-slate-900'}>{item.count}</span>}
            </>
          );
          const active = item.children
            ? item.children.some(child => child.path === activePath) || route.parent?.label === item.title
            : item.path === activePath;
          const style = `flex items-center gap-3 w-full px-4 py-3 ${active
            ? 'bg-blue-600 font-semibold text-white shadow-[inset_4px_0_0_#93c5fd]'
            : 'hover:bg-gray-800 focus-visible:bg-gray-800'}`;
          return (
            <div
              key={item.title}
              className="relative"
              onMouseEnter={() => showItem(item.title, !isExpanded && hoveredItem && !open ? 200 : 0)}
              onMouseLeave={() => showItem(null, 350)}
              onBlur={event => {
                if (open && !event.currentTarget.contains(event.relatedTarget)) showItem(null);
              }}
              onKeyDown={event => {
                if (event.key === 'Escape' && open) {
                  event.currentTarget.querySelector('button')?.focus();
                  showItem(null);
                }
              }}
            >
              {item.path ? (
                <Link to={item.path} aria-current={current(item.path)} aria-label={item.title} className={style}>{content}</Link>
              ) : (
                <button type="button" aria-label={item.title} aria-expanded={open}
                  onClick={() => showItem(item.title)} className={style}>
                  {content}
                </button>
              )}
              {open && (item.children || !isExpanded) && (
                <div
                  className={`absolute z-50 ${isExpanded ? 'top-full left-10' : 'left-full top-0 pl-1'}`}
                  onMouseEnter={() => showItem(item.title)}
                  onFocus={() => showItem(item.title)}
                >
                  <div className="min-w-[200px] rounded-lg border border-gray-700 bg-gray-800 py-2 shadow-lg">
                    {item.children ? item.children.map(child => (
                      <Link key={child.path} to={child.path} onClick={() => showItem(null)}
                        aria-current={current(child.path)} className={submenuStyle(child.path)}>
                        {child.title}
                      </Link>
                    )) : (
                      <Link to={item.path} tabIndex={-1} className={submenuStyle(item.path)}>{item.title}</Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;
