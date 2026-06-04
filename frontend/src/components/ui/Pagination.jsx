import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, setPage, data }) {
  if (!data) return null;
  const totalPages = data.total_pages || 1;
  const count = data.count || 0;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
      <span>
        {count} record{count === 1 ? "" : "s"} · page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <button
          className="btn-secondary px-3 py-1.5"
          disabled={!data.previous}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>
        <button
          className="btn-secondary px-3 py-1.5"
          disabled={!data.next}
          onClick={() => setPage((p) => p + 1)}
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
