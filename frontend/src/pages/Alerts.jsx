import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useAlerts, useResolveAlert } from "../api/hooks.js";
import { useAuth } from "../auth/AuthContext.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import Badge, { statusTone } from "../components/ui/Badge.jsx";
import { formatDate } from "../lib/utils.js";

export default function Alerts() {
  const { role } = useAuth();
  const canEdit = role === "SUPER_ADMIN" || role === "INVENTORY_MANAGER";

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("ACTIVE");
  const { data, isLoading } = useAlerts({ page, status, ordering: "available_stock" });
  const resolve = useResolveAlert();

  const columns = [
    { key: "product_sku", header: "SKU", render: (r) => <span className="font-mono text-xs">{r.product_sku}</span> },
    { key: "product_name", header: "Product", render: (r) => <span className="font-medium">{r.product_name}</span> },
    { key: "warehouse_name", header: "Warehouse" },
    {
      key: "available_stock",
      header: "Available / Threshold",
      render: (r) => (
        <span className="badge bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
          {r.available_stock} / {r.threshold}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <Badge tone={statusTone(r.status)}>{r.status_display}</Badge> },
    { key: "created_at", header: "Raised", render: (r) => <span className="text-xs">{formatDate(r.created_at)}</span> },
    {
      key: "actions",
      header: "",
      render: (r) =>
        canEdit && r.status === "ACTIVE" ? (
          <button
            onClick={() => resolve.mutate(r.id)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <CheckCircle2 className="h-4 w-4" /> Resolve
          </button>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader title="Low Stock Alerts" subtitle="Products at or below their threshold" />

      <div className="mb-4 flex gap-2">
        {["ACTIVE", "RESOLVED", ""].map((s) => (
          <button
            key={s || "all"}
            onClick={() => { setStatus(s); setPage(1); }}
            className={`btn px-3 py-1.5 text-sm ${status === s ? "bg-brand-600 text-white" : "btn-secondary"}`}
          >
            {s === "" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <DataTable columns={columns} rows={data?.results} loading={isLoading} emptyText="No alerts. Stock levels are healthy." />
      <Pagination page={page} setPage={setPage} data={data} />
    </div>
  );
}
