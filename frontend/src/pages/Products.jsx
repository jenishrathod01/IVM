import { useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import {
  useProducts,
  useCategories,
  useBrands,
  useProductMutations,
} from "../api/hooks.js";
import { useAuth } from "../auth/AuthContext.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import Modal from "../components/ui/Modal.jsx";
import Badge, { statusTone } from "../components/ui/Badge.jsx";
import { apiError, formatCurrency, useDebounce } from "../lib/utils.js";

const EMPTY = {
  sku: "",
  name: "",
  category: "",
  brand: "",
  description: "",
  cost_price: 0,
  selling_price: 0,
  barcode: "",
  low_stock_threshold: 10,
  status: "ACTIVE",
};

export default function Products() {
  const { role } = useAuth();
  const canEdit = role === "SUPER_ADMIN" || role === "INVENTORY_MANAGER";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const debounced = useDebounce(search);

  const { data, isLoading } = useProducts({
    page,
    search: debounced,
    status,
    category,
  });
  const { data: categories } = useCategories({ page_size: 200 });
  const { data: brands } = useBrands({ page_size: 200 });
  const { create, update, remove } = useProductMutations();

  const [modal, setModal] = useState(null); // {mode, product}
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  function openCreate() {
    setForm(EMPTY);
    setError("");
    setModal({ mode: "create" });
  }
  function openEdit(p) {
    setForm({
      sku: p.sku,
      name: p.name,
      category: p.category || "",
      brand: p.brand || "",
      description: p.description || "",
      cost_price: p.cost_price,
      selling_price: p.selling_price,
      barcode: p.barcode || "",
      low_stock_threshold: p.low_stock_threshold,
      status: p.status,
    });
    setError("");
    setModal({ mode: "edit", product: p });
  }

  async function submit() {
    setError("");
    const payload = {
      ...form,
      category: form.category || null,
      brand: form.brand || null,
    };
    try {
      if (modal.mode === "create") await create.mutateAsync(payload);
      else await update.mutateAsync({ id: modal.product.id, ...payload });
      setModal(null);
    } catch (e) {
      setError(apiError(e));
    }
  }

  async function onDelete(p) {
    if (!confirm(`Delete product "${p.name}"?`)) return;
    await remove.mutateAsync(p.id);
  }

  const columns = [
    { key: "sku", header: "SKU", render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
    { key: "name", header: "Product", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "category_name", header: "Category", render: (r) => r.category_name || "—" },
    { key: "brand_name", header: "Brand", render: (r) => r.brand_name || "—" },
    { key: "selling_price", header: "Price", render: (r) => formatCurrency(r.selling_price) },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge tone={statusTone(r.status)}>{r.status_display}</Badge>,
    },
    {
      key: "actions",
      header: "",
      render: (r) =>
        canEdit ? (
          <div className="flex gap-1">
            <button onClick={() => openEdit(r)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800">
              <Pencil className="h-4 w-4" />
            </button>
            <button onClick={() => onDelete(r)} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Manage your product catalog"
        actions={
          canEdit && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Product
            </button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search by SKU, name, barcode..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select className="input max-w-[180px]" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="DISCONTINUED">Discontinued</option>
        </select>
        <select className="input max-w-[180px]" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {categories?.results?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <DataTable columns={columns} rows={data?.results} loading={isLoading} />
      <Pagination page={page} setPage={setPage} data={data} />

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.mode === "create" ? "Add Product" : "Edit Product"}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-primary" onClick={submit} disabled={create.isPending || update.isPending}>
              Save
            </button>
          </>
        }
      >
        {error && <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300">{error}</div>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label">SKU</label>
            <input className="input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </div>
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">—</option>
              {categories?.results?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Brand</label>
            <select className="input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })}>
              <option value="">—</option>
              {brands?.results?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Cost Price</label>
            <input type="number" className="input" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} />
          </div>
          <div>
            <label className="label">Selling Price</label>
            <input type="number" className="input" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} />
          </div>
          <div>
            <label className="label">Barcode</label>
            <input className="input" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
          </div>
          <div>
            <label className="label">Low Stock Threshold</label>
            <input type="number" className="input" value={form.low_stock_threshold} onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })} />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="DISCONTINUED">Discontinued</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
