import { useState } from "react";
import { Search } from "lucide-react";
import { useMovements, useWarehouses } from "../api/hooks.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import Badge from "../components/ui/Badge.jsx";
import { formatDate, useDebounce } from "../lib/utils.js";

const TYPE_TONE = {
  STOCK_IN: "green",
  STOCK_OUT: "red",
  RESERVE: "amber",
  RELEASE: "blue",
  TRANSFER: "brand",
  DAMAGED: "red",
  ADJUSTMENT: "slate",
};
const TYPE_BADGE = { ...TYPE_TONE, TRANSFER: "blue" };

const TYPES = ["STOCK_IN", "STOCK_OUT", "RESERVE", "RELEASE", "TRANSFER", "DAMAGED", "ADJUSTMENT"];

export default function Movements() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [warehouse, setWarehouse] = useState("");
  const debounced = useDebounce(search);

  const { data, isLoading } = useMovements({
    page,
    search: debounced,
    movement_type: type,
    warehouse,
    ordering: "-created_at",
  });
  const { data: warehouses } = useWarehouses({ page_size: 200 });

  const columns = [
    { key: "created_at", header: "Date", render: (r) => <span className="text-xs">{formatDate(r.created_at)}</span> },
    {
      key: "movement_type",
      header: "Type",
      render: (r) => <Badge tone={TYPE_BADGE[r.movement_type] || "slate"}>{r.movement_type_display}</Badge>,
    },
    { key: "product_sku", header: "SKU", render: (r) => <span className="font-mono text-xs">{r.product_sku}</span> },
    { key: "product_name", header: "Product" },
    {
      key: "warehouse_name",
      header: "Warehouse",
      render: (r) =>
        r.destination_warehouse_name
          ? `${r.warehouse_name} → ${r.destination_warehouse_name}`
          : r.warehouse_name,
    },
    { key: "quantity", header: "Qty", render: (r) => <span className="font-semibold">{r.quantity}</span> },
    { key: "reference_number", header: "Ref", render: (r) => r.reference_number || "—" },
    { key: "created_by_username", header: "By", render: (r) => r.created_by_username || "system" },
  ];

  return (
    <div>
      <PageHeader title="Stock Movements" subtitle="Full audit trail of every stock change" />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search SKU / product / ref..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input max-w-[180px]" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
        </select>
        <select className="input max-w-[200px]" value={warehouse} onChange={(e) => { setWarehouse(e.target.value); setPage(1); }}>
          <option value="">All warehouses</option>
          {warehouses?.results?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      <DataTable columns={columns} rows={data?.results} loading={isLoading} />
      <Pagination page={page} setPage={setPage} data={data} />
    </div>
  );
}
