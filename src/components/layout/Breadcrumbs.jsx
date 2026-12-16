import { ChevronRight, House } from "lucide-react";
import { Link, matchRoutes, useLocation } from "react-router-dom";
import { usePermissions } from "../../context/PermissionContext";
import { hasPermission } from "../../utils/Permission";

const dashboard = { label: "Dashboard", path: "/dashboard", permission: "dashboard_view" };
const events = { label: "Events", path: "/events", permission: "event_view" };
const users = { label: "Users", path: "/users", permission: "user_view" };
const templates = { label: "Templates", path: "/templates" };
const contributions = { label: "Contributions", path: "/contributions" };
const invitations = { label: "Invitations" };
const reminders = { label: "Reminders" };
const viewReminders = { label: "View Reminders", path: "/reminders/view" };
const contributionReminders = { label: "View Reminders", path: "/contributions/view-reminders" };

const routes = [
  dashboard, events, users, templates, contributions,
  { path: "/subscription", label: "Subscription" },
  { path: "/admin/subscriptions", label: "Subscriptions" },
  { path: "/admin/subscriptions/reminders", parent: { path: "/admin/subscriptions", label: "Subscriptions" }, label: "SMS reminders" },
  { path: "/owners", label: "Owners" },
  { path: "/newcontract", parent: { path: "/owners", label: "Owners" }, label: "Register" },
  { path: "/events/create", parent: events, label: "Create Invitation" },
  { path: "/viewevents/:id", parent: events, label: "Event Details" },
  { path: "/editevents/:id/edit", parent: events, label: "Edit Event" },
  { path: "/events/reports/:id", parent: events, label: "Event Reports" },
  { path: "/events/:id/scan-permissions", parent: events, label: "Scan Permissions" },
  { path: "/invitations/add", parent: invitations, label: "Add Invited Guests" },
  { path: "/invitations/generate", parent: invitations, label: "Generate Invitations" },
  { path: "/invitations/generate-added", parent: invitations, label: "Generate Invitations for Added Guests" },
  { path: "/invitations/send", parent: invitations, label: "Send Invitations" },
  { path: "/invitations/send-added", parent: invitations, label: "Send Invitations to Added Guests" },
  { path: "/invitations/status", parent: invitations, label: "Invitation Status" },
  { path: "/invitations/thank-you", parent: invitations, label: "Send Thank You Message" },
  { path: "/messages", label: "Messages" },
  { path: "/templates/create", parent: templates, label: "Create Template" },
  { path: "/qr/logs", parent: { label: "QR Check-in" }, label: "Check-in Logs" },
  { path: "/users/add", parent: users, label: "Add User" },
  { path: "/users/permissions/:userId", parent: users, label: "Roles & Permissions" },
  { path: "/users/edit/:id", parent: users, label: "Edit User" },
  { path: "/contributions/create", parent: contributions, label: "Create Contribution" },
  { path: "/contributions/:eventId", parent: contributions, label: "Contribution Details" },
  { path: "/contributions/generate", parent: contributions, label: "Generate Contribution Cards" },
  { path: "/contributions/send", parent: contributions, label: "Send Contribution" },
  { path: "/contributions/send-reminders", parent: contributions, label: "Send Reminders" },
  { ...contributionReminders, parent: contributions },
  { path: "/contributions/view-reminders/:eventId/:reminderId", parent: contributions, section: contributionReminders, label: "Guest List" },
  { path: "/reminders/send", parent: reminders, label: "Send Reminders" },
  { ...viewReminders, parent: reminders },
  { path: "/reminders/view/:eventId/:reminderId", parent: reminders, section: viewReminders, label: "Guest List" },
  { path: "/401", label: "Unauthorized" },
  { path: "/403", label: "Forbidden" },
  { path: "/xx", label: "No Permissions" },
  { path: "/logout", label: "Logout" },
  { path: "*", label: "Page Not Found" },
];

export default function Breadcrumbs({ currentLabel }) {
  const { permissions } = usePermissions();
  const [{ route }] = matchRoutes(routes, useLocation());
  const trail = route === dashboard
    ? [dashboard]
    : [dashboard, route.parent, route.section, route].filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0 text-sm">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-gray-600 sm:gap-x-2">
        {trail.map(({ label, path, permission }, index) => {
          const current = index === trail.length - 1;
          const canLink = path && (!permission || hasPermission(permissions, permission));
          return (
            <li key={label} className="flex min-w-0 items-center gap-1 sm:gap-2">
              {index > 0 && <ChevronRight size={15} aria-hidden="true" className="shrink-0 text-gray-400" />}
              {current ? (
                <span aria-current="page" className="font-semibold text-gray-900 [overflow-wrap:anywhere]">{currentLabel || label}</span>
              ) : canLink ? (
                <Link to={path} className="flex items-center gap-2 hover:text-blue-700 hover:underline">
                  {index === 0 && <House size={16} aria-hidden="true" />}
                  <span className={index === 0 ? "sr-only sm:not-sr-only" : undefined}>{label}</span>
                </Link>
              ) : <span>{label}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
