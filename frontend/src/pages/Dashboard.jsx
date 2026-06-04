import {
  Package,
  Warehouse,
  Boxes,
  CheckCircle2,
  Lock,
  AlertTriangle,
  Ban,
  TrendingUp,
  PieChart as PieIcon,
  BarChart3,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboard } from "../api/hooks.js";
import StatCard from "../components/dashboard/StatCard.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import Spinner from "../components/ui/Spinner.jsx";

const PIE_COLORS = ["#6366f1", "#a855f7", "#22c55e", "#f59e0b", "#ef4444", "#14b8a6"];

function buildTrendSeries(trends = []) {
  const map = {};
  trends.forEach(({ day, movement_type, total }) => {
    map[day] = map[day] || { day };
    map[day][movement_type] = total;
  });
  return Object.values(map).sort((a, b) => (a.day < b.day ? -1 : 1));
}

function GlassTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-xs shadow-elevated backdrop-blur-md dark:border-white/10 dark:bg-slate-900/90">
      {label && <p className="mb-1 font-semibold text-slate-600 dark:text-slate-300">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name}: <b className="text-slate-700 dark:text-slate-200">{p.value}</b>
        </p>
      ))}
    </div>
  );
}

function ChartCard({ icon: Icon, title, children }) {
  return (
    <div className="card">
      <div className="mb-5 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand-600 dark:text-brand-300">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="font-bold tracking-tight">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useDashboard();

  if (isLoading || !data) return <Spinner />;

  const s = data.summary;
  const trendSeries = buildTrendSeries(data.movement_trends);
  const axisColor = "#94a3b8";

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Real-time overview of inventory across all warehouses"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Products" value={s.total_products} icon={Package} tone="brand" />
        <StatCard label="Warehouses" value={s.total_warehouses} icon={Warehouse} tone="slate" />
        <StatCard label="Current Stock" value={s.current_stock} icon={Boxes} tone="brand" />
        <StatCard label="Available Stock" value={s.available_stock} icon={CheckCircle2} tone="green" />
        <StatCard label="Reserved Stock" value={s.reserved_stock} icon={Lock} tone="amber" />
        <StatCard label="Damaged Stock" value={s.damaged_stock} icon={Ban} tone="red" />
        <StatCard label="Low Stock Items" value={s.low_stock_items} icon={AlertTriangle} tone="red" />
        <StatCard
          label="Stock Health"
          value={
            s.current_stock
              ? Math.round((s.available_stock / s.current_stock) * 100) + "%"
              : "—"
          }
          icon={TrendingUp}
          tone="green"
          currency
          hint="Available ÷ Current"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard icon={TrendingUp} title="Stock Movement Trends (14 days)">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trendSeries} margin={{ left: -16, right: 8, top: 4 }}>
              <defs>
                <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gTr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={axisColor} strokeOpacity={0.15} vertical={false} />
              <XAxis dataKey="day" fontSize={11} stroke={axisColor} tickLine={false} axisLine={false} />
              <YAxis fontSize={11} stroke={axisColor} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<GlassTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="STOCK_IN" stroke="#22c55e" strokeWidth={2.5} fill="url(#gIn)" />
              <Area type="monotone" dataKey="STOCK_OUT" stroke="#ef4444" strokeWidth={2.5} fill="url(#gOut)" />
              <Area type="monotone" dataKey="TRANSFER" stroke="#6366f1" strokeWidth={2.5} fill="url(#gTr)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={PieIcon} title="Warehouse Inventory Distribution">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data.warehouse_distribution}
                dataKey="current_stock"
                nameKey="warehouse"
                innerRadius={62}
                outerRadius={100}
                paddingAngle={3}
                cornerRadius={6}
              >
                {data.warehouse_distribution.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="none" />
                ))}
              </Pie>
              <Tooltip content={<GlassTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={BarChart3} title="Top Products by Stock">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.top_products_by_stock} layout="vertical" margin={{ left: 16 }}>
              <defs>
                <linearGradient id="gBar" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={axisColor} strokeOpacity={0.15} horizontal={false} />
              <XAxis type="number" fontSize={11} stroke={axisColor} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="sku" width={72} fontSize={11} stroke={axisColor} tickLine={false} axisLine={false} />
              <Tooltip content={<GlassTooltip />} cursor={{ fill: "rgba(99,102,241,0.06)" }} />
              <Bar dataKey="total_stock" fill="url(#gBar)" radius={[0, 8, 8, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={AlertTriangle} title="Low Stock Products">
          {data.low_stock_products.length ? (
            <ul className="divide-y divide-slate-100 dark:divide-white/5">
              {data.low_stock_products.map((p, i) => (
                <li key={i} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
                      <Package className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.sku} · {p.warehouse}</p>
                    </div>
                  </div>
                  <span className="badge bg-rose-50 text-rose-600 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20">
                    {p.available_stock} / {p.threshold}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex h-[240px] flex-col items-center justify-center text-center">
              <CheckCircle2 className="mb-2 h-10 w-10 text-emerald-400" />
              <p className="text-sm font-medium text-slate-500">All stock levels are healthy.</p>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}