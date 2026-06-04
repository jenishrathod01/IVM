import { useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { useWarehouses, useWarehouseMutations } from "../api/hooks.js";
import { useAuth } from "../auth/AuthContext.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import Modal from "../components/ui/Modal.jsx";
import Badge, { statusTone } from "../components/ui/Badge.jsx";
import { apiError, useDebounce } from "../lib/utils.js";

const EMPTY = { name: "", code: "", location: "", manager_name: "", status: "ACTIVE" };

export default function Warehouses() {
  const { role } = useAuth();
  const canEdit = role === "SUPER_ADMIN" || role === "INVENTORY_MANAGER";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  const { data, isLoading } = useWarehouses({ page, search: debounced });
  const { create, update, remove } = useWarehouseMutations();

  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  function openCreate() {
    setForm(EMPTY);
    setError("");
    setModal({ mode: "create" });
  }
  function openEdit(w) {
    setForm({
      name: w.name,
      code: w.code || "",
      location: w.location || "",
      manager_name: w.manager_name || "",
      status: w.status,
    });
    setError("");
    setModal({ mode: "edit", warehouse: w });
  }
  async function submit() {
    setError("");
    try {
      if (modal.mode === "create") await create.mutateAsync(form);
      else await update.mutateAsync({ id: modal.warehouse.id, ...form });
      setModal(null);
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function onDelete(w) {
    if (!confirm(`Delete warehouse "${w.name}"?`)) return;
    await remove.mutateAsync(w.id);
  }

  const columns = [
    { key: "name", header: "Warehouse", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "code", header: "Code", render: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: "location", header: "Location", render: (r) => r.location || "—" },
    { key: "manager_name", header: "Manager", render: (r) => r.manager_name || "—" },
    { key: "status", header: "Status", render: (r) => <Badge tone={statusTone(r.status)}>{r.status_display}</Badge> },
    {
      key: "actions",
      header: "",
      render: (r) =>
        canEdit ? (
          <div className="flex gap-1">
            <button onClick={() => openEdit(r)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"><Pencil className="h-4 w-4" /></button>
            <button onClick={() => onDelete(r)} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"><Trash2 className="h-4 w-4" /></button>
          </div>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Warehouses"
        subtitle="Manage storage locations"
        actions={canEdit && <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Warehouse</button>}
      />

      <div className="mb-4 relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input className="input pl-9" placeholder="Search warehouses..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      <DataTable columns={columns} rows={data?.results} loading={isLoading} />
      <Pagination page={page} setPage={setPage} data={data} />

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.mode === "create" ? "Add Warehouse" : "Edit Warehouse"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-primary" onClick={submit} disabled={create.isPending || update.isPending}>Save</button>
          </>
        }
      >
        {error && <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300">{error}</div>}
        <div className="space-y-3">
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Code (auto-generated if blank)</label>
            <input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div>
            <label className="label">Manager Name</label>
            <input className="input" value={form.manager_name} onChange={(e) => setForm({ ...form, manager_name: e.target.value })} />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
