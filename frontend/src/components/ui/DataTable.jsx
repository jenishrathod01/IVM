import Spinner from "./Spinner.jsx";

/**
 * Lightweight data table.
 * columns: [{ key, header, render?(row), className? }]
 */
export default function DataTable({ columns, rows, loading, emptyText = "No records found." }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card dark:border-white/10 dark:bg-slate-900/70">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-white/5">
              {columns.map((c) => (
                <th key={c.key} className="table-th">
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={columns.length}>
                  <Spinner />
                </td>
              </tr>
            ) : rows?.length ? (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="group transition-colors hover:bg-brand-50/40 dark:hover:bg-white/5"
                >
                  {columns.map((c) => (
                    <td key={c.key} className={`table-td ${c.className || ""}`}>
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-5 py-14 text-center">
                  <p className="text-sm font-medium text-slate-400">{emptyText}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}