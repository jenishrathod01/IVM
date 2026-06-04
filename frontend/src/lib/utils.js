import { useEffect, useState } from "react";

export function classNames(...args) {
  return args.filter(Boolean).join(" ");
}

export function formatNumber(n) {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat().format(n);
}

export function formatCurrency(n) {
  if (n === null || n === undefined || n === "") return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n));
}

export function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

export function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export function apiError(error, fallback = "Something went wrong") {
  const d = error?.response?.data;
  if (!d) return error?.message || fallback;
  if (typeof d === "string") return d;
  if (d.detail) return d.detail;
  // surface first field error
  const first = Object.entries(d)[0];
  if (first) {
    const [field, msg] = first;
    return `${field}: ${Array.isArray(msg) ? msg[0] : msg}`;
  }
  return fallback;
}
