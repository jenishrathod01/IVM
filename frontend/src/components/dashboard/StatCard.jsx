import { formatNumber } from "../../lib/utils.js";

const TONES = {
  brand: {
    icon: "bg-brand-gradient text-white shadow-glow",
    glow: "from-brand-500/10",
  },
  green: {
    icon: "bg-gradient-to-br from-emerald-400 to-emerald-600 text-white",
    glow: "from-emerald-500/10",
  },
  amber: {
    icon: "bg-gradient-to-br from-amber-400 to-orange-500 text-white",
    glow: "from-amber-500/10",
  },
  red: {
    icon: "bg-gradient-to-br from-rose-400 to-red-600 text-white",
    glow: "from-rose-500/10",
  },
  slate: {
    icon: "bg-gradient-to-br from-slate-500 to-slate-700 text-white",
    glow: "from-slate-500/10",
  },
};

export default function StatCard({ label, value, icon: Icon, tone = "brand", currency, hint }) {
  const t = TONES[tone] || TONES.brand;
  return (
    <div className="card card-hover group relative overflow-hidden">
      {/* soft corner glow */}
      <div
        className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${t.glow} to-transparent blur-2xl`}
      />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {currency ? value : formatNumber(value)}
          </p>
          {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        </div>
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${t.icon} transition-transform duration-300 group-hover:scale-110`}
        >
          {Icon && <Icon className="h-6 w-6" />}
        </div>
      </div>
    </div>
  );
}