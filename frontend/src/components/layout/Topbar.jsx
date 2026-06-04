import { Menu, Moon, Sun, LogOut, Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useTheme } from "../../theme/ThemeContext.jsx";
import { useAlerts } from "../../api/hooks.js";

const ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  INVENTORY_MANAGER: "Inventory Manager",
  WAREHOUSE_STAFF: "Warehouse Staff",
};

export default function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { data: alerts } = useAlerts({ status: "ACTIVE", page_size: 1 });
  const alertCount = alerts?.count || 0;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/70 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60 lg:px-8">
      <button
        onClick={onMenu}
        className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="hidden sm:block">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Welcome back, {user?.first_name || user?.username} 👋
        </p>
        <p className="text-xs text-slate-400">Here's what's happening in your inventory today.</p>
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
        <Link
          to="/alerts"
          className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
          title="Low-stock alerts"
        >
          <Bell className="h-5 w-5" />
          {alertCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
              {alertCount > 9 ? "9+" : alertCount}
            </span>
          )}
        </Link>

        <button
          onClick={toggle}
          className="rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
          title="Toggle theme"
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        <div className="mx-1 hidden h-8 w-px bg-slate-200 dark:bg-white/10 sm:block" />

        <Link to="/profile" className="flex items-center gap-2.5 rounded-xl p-1 pr-2 hover:bg-slate-100 dark:hover:bg-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient text-sm font-bold uppercase text-white shadow-glow">
            {user?.username?.[0] || "?"}
          </div>
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-sm font-semibold">{user?.username}</div>
            <div className="text-[11px] text-slate-400">{ROLE_LABELS[user?.role] || user?.role}</div>
          </div>
        </Link>

        <button
          onClick={logout}
          className="rounded-xl p-2.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
          title="Logout"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
