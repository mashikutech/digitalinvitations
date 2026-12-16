import React, { useState, useEffect } from "react";
import { usePermissions } from "../../context/PermissionContext";
import Breadcrumbs from "./Breadcrumbs";
import Sidebar from "./Sidebar";
import { LogOut, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { getProfile } from "../../utils/session";

const Layout = ({ children, breadcrumbLabel }) => {
  const { billing } = usePermissions();
  const remaining = Math.ceil((Date.parse(billing?.endDate) - Date.now()) / 86400000);
  const { firstName, lastName, email } = getProfile();
  const name = [firstName, lastName].filter(Boolean).join(" ");

  // sidebar state, persisted in localStorage
  const [isExpanded, setIsExpanded] = useState(() => {
    const saved = localStorage.getItem("sidebarExpanded");
    if (saved !== null) return JSON.parse(saved);

    // default: expanded on desktop, collapsed on mobile
    return window.innerWidth >= 768;
  });

  useEffect(() => {
    localStorage.setItem("sidebarExpanded", JSON.stringify(isExpanded));
  }, [isExpanded]);

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <Sidebar isExpanded={isExpanded} setIsExpanded={setIsExpanded} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-0">
        {/* Top Navbar */}
        <header className="min-h-16 shrink-0 bg-white shadow flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2">
          {/* Hamburger button (only visible on small screens) */}
          <button
            aria-label="Toggle sidebar"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded hover:bg-gray-200 md:hidden"
          >
            <Menu size={24} />
          </button>

          <div className="order-last w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
            <Breadcrumbs currentLabel={breadcrumbLabel} />
          </div>
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-3 sm:max-w-[50%] sm:flex-initial">
            {(name || email) && (
              <div className="min-w-0 text-right">
                <div className="truncate text-sm font-semibold text-slate-900" title={name}>{name}</div>
                <div className="truncate text-xs text-slate-600" title={email}>{email}</div>
              </div>
            )}
            <Link to="/logout" aria-label="Logout" title="Logout"
              className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 p-2 text-sm font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 lg:px-3">
              <LogOut size={17} aria-hidden="true" />
              <span className="hidden lg:inline">Logout</span>
            </Link>
          </div>
        </header>

        {/* Content area */}
        <main className="flex-1 overflow-y-auto bg-gray-100 p-4">
          {billing?.canPay && billing.status === 'Active' && remaining <= 7 && (
            <div role="status" className={`mx-auto mb-3 flex max-w-7xl flex-wrap justify-between gap-2 rounded-lg p-3 text-sm ${
              remaining <= 1 ? 'bg-rose-50 text-rose-800' : remaining <= 3 ? 'bg-amber-50 text-amber-900' : 'bg-blue-50 text-blue-800'
            }`}>
              <span>{remaining <= 1 ? 'Your subscription expires within 24 hours.' : `Your subscription expires in ${remaining} days.`}</span>
              <Link to="/subscription" className="font-semibold underline">Renew now</Link>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
