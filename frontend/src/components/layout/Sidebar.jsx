import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Warehouse,
  Boxes,
  ArrowLeftRight,
  Bell,
  User,
  Sparkles,
} from "lucide-react";
import { classNames } from "../../lib/utils.js";

const SECTIONS = [
  {
    title: "Overview",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    title: "Catalog",
    items: [
      { to: "/products", label: "Products", icon: Package },
      { to: "/warehouses", label: "Warehouses", icon: Warehouse },
    ],
  },
  {
    title: "Operations",
    items: [
      { to: "/inventory", label: "Inventory", icon: Boxes },
      { to: "/movements", label: "Stock Movements", icon: ArrowLeftRight },
      { to: "/alerts", label: "Alerts", icon: Bell },
    ],
  },
  {
    title: "Account",
    items: [{ to: "/profile", label: "Profile", icon: User }],
  },
];

export default function Sidebar({ open, onClose, onResize, min = 220, max = 480, defaultWidth = 288 }) {
  // Drag the right edge to resize the sidebar (desktop only). Since the aside
  // is pinned to the left edge, the pointer's clientX is the desired width.
  const startResize = (e) => {
    if (!onResize) return;
    e.preventDefault();
    const onMove = (ev) => {
      onResize(Math.min(max, Math.max(min, ev.clientX)));
    };
    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside
        className={classNames(
          "fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col border-r transition-transform duration-300 lg:w-[var(--sb-w)] lg:translate-x-0",
          "border-slate-200/70 bg-white/80 backdrop-blur-xl",
          "dark:border-white/10 dark:bg-slate-900/80",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 px-6">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow">
            <Boxes className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight">
              IVM<span className="text-gradient"> Suite</span>
            </div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
              Inventory System
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
          {SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                {section.title}
              </p>
              <div className="space-y-1">
                {section.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      classNames(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                        isActive
                          ? "bg-brand-soft text-brand-700 shadow-sm dark:text-brand-200"
                          : "text-slate-500 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={classNames(
                            "absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand-gradient transition-all duration-200",
                            isActive ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <Icon
                          className={classNames(
                            "h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110",
                            isActive ? "text-brand-600 dark:text-brand-300" : ""
                          )}
                        />
                        {label}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer upsell card */}
        <div className="m-4 rounded-2xl bg-brand-gradient p-4 text-white shadow-glow">
          <div className="mb-1 flex items-center gap-1.5 text-sm font-bold">
            <Sparkles className="h-4 w-4" /> Pro Insights
          </div>
          <p className="text-xs text-white/80">
            Real-time stock analytics across every warehouse.
          </p>
        </div>

        {/* Drag handle — resize the sidebar (desktop only). Double-click resets. */}
        <div
          onPointerDown={startResize}
          onDoubleClick={() => onResize?.(defaultWidth)}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          title="Drag to resize · double-click to reset"
          className="group absolute inset-y-0 -right-1.5 hidden w-3 cursor-col-resize touch-none lg:block"
        >
          <div className="ml-auto mr-1 h-full w-0.5 rounded-full bg-transparent transition-colors duration-150 group-hover:bg-brand-400/70 group-active:bg-brand-500" />
        </div>
      </aside>
    </>
  );
}
