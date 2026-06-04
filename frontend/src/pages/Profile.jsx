import { User, Mail, Shield, Phone, LogOut } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import Badge from "../components/ui/Badge.jsx";

const ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  INVENTORY_MANAGER: "Inventory Manager",
  WAREHOUSE_STAFF: "Warehouse Staff",
};

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0 dark:border-slate-800">
      <Icon className="h-5 w-5 text-slate-400" />
      <span className="w-32 text-sm text-slate-500 dark:text-slate-400">{label}</span>
      <span className="font-medium">{value || "—"}</span>
    </div>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account details" />

      <div className="max-w-xl">
        <div className="card">
          <div className="mb-4 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-2xl font-bold uppercase text-white">
              {user?.username?.[0]}
            </div>
            <div>
              <h2 className="text-xl font-bold">
                {user?.first_name || user?.username}{" "}
                {user?.last_name}
              </h2>
              <Badge tone="blue">{ROLE_LABELS[user?.role] || user?.role}</Badge>
            </div>
          </div>

          <Row icon={User} label="Username" value={user?.username} />
          <Row icon={Mail} label="Email" value={user?.email} />
          <Row icon={Shield} label="Role" value={ROLE_LABELS[user?.role] || user?.role} />
          <Row icon={Phone} label="Phone" value={user?.phone} />

          <button onClick={logout} className="btn-danger mt-5 w-full">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
