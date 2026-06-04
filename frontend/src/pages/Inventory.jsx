import { useState } from "react";
import { Search, ArrowDownToLine, ArrowUpFromLine, Lock, Unlock, Ban, SlidersHorizontal, ArrowLeftRight } from "lucide-react";
import { useInventory, useWarehouses, useInventoryActions } from "../api/hooks.js";
import { useAuth } from "../auth/AuthContext.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import Modal from "../components/ui/Modal.jsx";
import { apiError, useDebounce } from "../lib/utils.js";

const ACTIONS = [
  { key: "stockIn", label: "Stock In", icon: ArrowDownToLine, tone: "text-green-600" },
  { key: "stockOut", label: "Stock Out", icon: ArrowUpFromLine, tone: "text-red-600" },
  { key: "reserve", label: "Reserve", icon: Lock, tone: "text-amber-600" },
  { key: "release", label: "Release", icon: Unlock, tone: "text-blue-600" },
  { key: "damaged", label: "Damaged", icon: Ban, tone: "text-rose-600" },
  { key: "adjust", label: "Adjust", icon: SlidersHorizontal, tone: "text-slate-600" },
  { key: "transfer", label: "Transfer", icon: ArrowLeftRight, tone: "text-brand-600" },
];

export default function Inventory() {
  const { role } = useAuth();
  const canEdit = role === "SUPER_ADMIN" || role === "INVENTORY_MANAGER";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [warehouse, setWarehouse] = useState("");
  const debounced = useDebounce(search);

  const { data, isLoading } = useInventory({ page, search: debounced, warehouse });
  const { data: warehouses } = useWarehouses({ page_size: 200 });
  const actions = useInventoryActions();

  const [modal, setModal] = useState(null); // {action, row}
  const [qty, setQty] = useState("");
  const [dest, setDest] = useState("");
  const [adjust, setAdjust] = useState({ current_stock: "", reserved_stock: "", damaged_stock: "" });
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  function openAction(action, row) {
    setModal({ action, row });
    setQty("");
    setDest("");
    setNotes("");
    setAdjust({
      current_stock: row.current_stock,
      reserved_stock: row.reserved_stock,
      damaged_stock: row.damaged_stock,
    });
    setError("");
  }

  async function submit() {
    const { action, row } = modal;
    setError("");
    try {
      if (action === "transfer") {
        await actions.transfer.mutateAsync({
          product: row.product,
          source_warehouse: row.warehouse,
          destination_warehouse: dest,
          quantity: Number(qty),
          notes,
        });
      } else if (action === "adjust") {
        await actions.adjust.mutateAsync({
          product: row.product,
          warehouse: row.warehouse,
          current_stock: Number(adjust.current_stock),
          reserved_stock: Number(adjust.reserved_stock),
          damaged_stock: Number(adjust.damaged_stock),
          notes,
        });
      } else {
        await actions[action].mutateAsync({
          product: row.product,
          warehouse: row.warehouse,
          quantity: Number(qty),
          notes,
        });
      }
      setModal(null);
    } catch (e) {
      setError(apiError(e));
    }
  }

  const columns = [
    { key: "product_sku", header: "SKU", render: (r) => <span className="font-mono text-xs">{r.product_sku}</span> },
    { key: "product_name", header: "Product", render: (r) => <span className="font-medium">{r.product_name}</span> },
    { key: "warehouse_name", header: "Warehouse" },
    { key: "current_stock", header: "Current", render: (r) => <span className="font-semibold">{r.current_stock}</span> },
    { key: "reserved_stock", header: "Reserved", render: (r) => <span className="text-amber-600">{r.reserved_stock}</span> },
    { key: "damaged_stock", header: "Damaged", render: (r) => <span className="text-rose-600">{r.damaged_stock}</span> },
    {
      key: "available_stock",
      header: "Available",
      render: (r) => (
        <span className={`font-bold ${r.is_low_stock ? "text-red-600" : "text-green-600"}`}>
          {r.available_stock}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        canEdit ? (
          <div className="flex flex-wrap gap-1">
            {ACTIONS.map((a) => (
              <button
                key={a.key}
                title={a.label}
                onClick={() => openAction(a.key, r)}
                className={`rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${a.tone}`}
              >
                <a.icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400">read-only</span>
        ),
    },
  ];

  const currentAction = ACTIONS.find((a) => a.key === modal?.action);

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Warehouse-wise stock levels & operations" />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search product / SKU..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input max-w-[220px]" value={warehouse} onChange={(e) => { setWarehouse(e.target.value); setPage(1); }}>
          <option value="">All warehouses</option>
          {warehouses?.results?.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      <DataTable columns={columns} rows={data?.results} loading={isLoading} />
      <Pagination page={page} setPage={setPage} data={data} />

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal ? `${currentAction.label} — ${modal.row.product_name}` : ""}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-primary" onClick={submit}>Confirm</button>
          </>
        }
      >
        {modal && (
          <div className="space-y-3">
            <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
              <p className="text-slate-500 dark:text-slate-400">
                {modal.row.warehouse_name} · Available <b>{modal.row.available_stock}</b> ·
                Current <b>{modal.row.current_stock}</b> · Reserved <b>{modal.row.reserved_stock}</b> ·
                Damaged <b>{modal.row.damaged_stock}</b>
              </p>
            </div>

            {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300">{error}</div>}

            {modal.action === "adjust" ? (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label">Current</label>
                  <input type="number" className="input" value={adjust.current_stock} onChange={(e) => setAdjust({ ...adjust, current_stock: e.target.value })} />
                </div>
                <div>
                  <label className="label">Reserved</label>
                  <input type="number" className="input" value={adjust.reserved_stock} onChange={(e) => setAdjust({ ...adjust, reserved_stock: e.target.value })} />
                </div>
                <div>
                  <label className="label">Damaged</label>
                  <input type="number" className="input" value={adjust.damaged_stock} onChange={(e) => setAdjust({ ...adjust, damaged_stock: e.target.value })} />
                </div>
              </div>
            ) : (
              <div>
                <label className="label">Quantity</label>
                <input type="number" min="1" className="input" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
              </div>
            )}

            {modal.action === "transfer" && (
              <div>
                <label className="label">Destination Warehouse</label>
                <select className="input" value={dest} onChange={(e) => setDest(e.target.value)}>
                  <option value="">Select warehouse...</option>
                  {warehouses?.results
                    ?.filter((w) => w.id !== modal.row.warehouse)
                    .map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="label">Notes (optional)</label>
              <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
