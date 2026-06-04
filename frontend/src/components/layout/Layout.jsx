import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";

// Resizable sidebar bounds (px). Default matches the original `w-72` (288px).
export const SIDEBAR_MIN = 220;
export const SIDEBAR_MAX = 480;
export const SIDEBAR_DEFAULT = 288;
const STORAGE_KEY = "ivm:sidebarWidth";

function loadWidth() {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    if (saved >= SIDEBAR_MIN && saved <= SIDEBAR_MAX) return saved;
  } catch {
    /* ignore unavailable storage */
  }
  return SIDEBAR_DEFAULT;
}

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(loadWidth);
  const location = useLocation();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(sidebarWidth));
    } catch {
      /* ignore unavailable storage */
    }
  }, [sidebarWidth]);

  return (
    <div className="app-bg min-h-screen" style={{ "--sb-w": `${sidebarWidth}px` }}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onResize={setSidebarWidth}
        min={SIDEBAR_MIN}
        max={SIDEBAR_MAX}
        defaultWidth={SIDEBAR_DEFAULT}
      />
      <div className="lg:pl-[var(--sb-w)]">
        <Topbar onMenu={() => setSidebarOpen(true)} />
        <main className="mx-auto max-w-7xl p-4 lg:p-8">
          <div key={location.pathname} className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
