import React, { useState, useEffect } from "react";
import Breadcrumbs from "./Breadcrumbs";
import Sidebar from "./Sidebar";
import { Menu } from "lucide-react"; // hamburger icon

const Layout = ({ children, breadcrumbLabel }) => {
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
        <header className="min-h-16 shrink-0 bg-white shadow flex items-center px-4 py-2">
          {/* Hamburger button (only visible on small screens) */}
          <button
            aria-label="Toggle sidebar"
            onClick={() => setIsExpanded(!isExpanded)}
            className="mr-4 p-2 rounded hover:bg-gray-200 md:hidden"
          >
            <Menu size={24} />
          </button>

          <Breadcrumbs currentLabel={breadcrumbLabel} />
        </header>

        {/* Content area */}
        <main className="flex-1 overflow-y-auto bg-gray-100 p-4">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
