import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import api from "./client.js";

/* ----------------------------- generic helpers ---------------------------- */
const buildParams = (params = {}) => {
  const clean = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) clean[k] = v;
  });
  return clean;
};

function useList(key, url, params) {
  return useQuery({
    queryKey: [key, params],
    queryFn: async () => {
      const { data } = await api.get(url, { params: buildParams(params) });
      return data;
    },
    placeholderData: keepPreviousData,
  });
}

/* -------------------------------- dashboard -------------------------------- */
export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get("/dashboard/")).data,
  });
}

/* -------------------------------- products --------------------------------- */
export const useProducts = (params) => useList("products", "/products/", params);
export const useCategories = (params) => useList("categories", "/categories/", params);
export const useBrands = (params) => useList("brands", "/brands/", params);

export function useProductMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["products"] });
  return {
    create: useMutation({
      mutationFn: (payload) => api.post("/products/", payload),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, ...payload }) => api.patch(`/products/${id}/`, payload),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id) => api.delete(`/products/${id}/`),
      onSuccess: invalidate,
    }),
  };
}

/* ------------------------------- warehouses -------------------------------- */
export const useWarehouses = (params) => useList("warehouses", "/warehouses/", params);

export function useWarehouseMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["warehouses"] });
  return {
    create: useMutation({
      mutationFn: (payload) => api.post("/warehouses/", payload),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, ...payload }) => api.patch(`/warehouses/${id}/`, payload),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id) => api.delete(`/warehouses/${id}/`),
      onSuccess: invalidate,
    }),
  };
}

/* -------------------------------- inventory -------------------------------- */
export const useInventory = (params) => useList("inventory", "/inventory/", params);
export const useMovements = (params) => useList("movements", "/movements/", params);
export const useAlerts = (params) => useList("alerts", "/alerts/", params);

function useInventoryAction(path, invalidate) {
  return useMutation({
    mutationFn: (payload) => api.post(`/inventory/${path}/`, payload),
    onSuccess: invalidate,
  });
}

export function useInventoryActions() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["inventory"] });
    qc.invalidateQueries({ queryKey: ["movements"] });
    qc.invalidateQueries({ queryKey: ["alerts"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };
  return {
    stockIn: useInventoryAction("stock-in", invalidate),
    stockOut: useInventoryAction("stock-out", invalidate),
    reserve: useInventoryAction("reserve", invalidate),
    release: useInventoryAction("release", invalidate),
    damaged: useInventoryAction("damaged", invalidate),
    adjust: useInventoryAction("adjust", invalidate),
    transfer: useInventoryAction("transfer", invalidate),
  };
}

export function useResolveAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.post(`/alerts/${id}/resolve/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alerts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
