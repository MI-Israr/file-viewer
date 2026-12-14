"use client";

import type { FitsTableData } from "@/utils/fits/types";

interface FitsTableViewerProps {
  tableData: FitsTableData | null;
  loading: boolean;
  error: string | null;
  onPageChange: (page: number) => void;
  currentPage: number;
  rowsPerPage: number;
}

export default function FitsTableViewer({
  tableData,
  loading,
  error,
  onPageChange,
  currentPage,
  rowsPerPage,
}: FitsTableViewerProps) {
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-outline-variant bg-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-on-surface-variant">
            Decoding table data...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/5">
        <p className="text-sm text-red-500">{error}</p>
      </div>
    );
  }

  if (!tableData) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-outline-variant bg-surface">
        <p className="text-sm text-on-surface-variant">
          No table data available.
        </p>
      </div>
    );
  }

  const totalPages = Math.ceil(tableData.totalRows / rowsPerPage);
  const startRow = tableData.offset + 1;
  const endRow = Math.min(
    tableData.offset + tableData.rows.length,
    tableData.totalRows,
  );

  return (
    <div className="space-y-3">
      {/* Table info */}
      <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs">
        <span className="text-on-surface-variant">
          {tableData.columns.length} columns ·{" "}
          {tableData.totalRows.toLocaleString()} total rows
        </span>
        <span className="text-on-surface-variant">
          Showing {startRow}–{endRow}
        </span>
      </div>

      {/* Table */}
      <div
        className="overflow-auto rounded-lg border border-outline-variant bg-surface"
        style={{ maxHeight: "60vh" }}
      >
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-surface">
            <tr className="border-b border-outline-variant">
              <th className="whitespace-nowrap px-3 py-2 text-left font-semibold text-on-surface-variant">
                #
              </th>
              {tableData.columns.map((col) => (
                <th
                  key={col.index}
                  className="whitespace-nowrap px-3 py-2 text-left font-semibold text-on-surface"
                >
                  {col.name}
                  {col.unit && (
                    <span className="ml-1 font-normal text-on-surface-variant">
                      ({col.unit})
                    </span>
                  )}
                  <span className="ml-1 font-mono text-[10px] font-normal text-on-surface-variant/60">
                    {col.format}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableData.rows.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                className="border-b border-outline-variant/30 hover:bg-surface-variant/5"
              >
                <td className="whitespace-nowrap px-3 py-1.5 font-mono text-on-surface-variant">
                  {tableData.offset + rowIdx + 1}
                </td>
                {row.map((cell, colIdx) => (
                  <td
                    key={colIdx}
                    className="whitespace-nowrap px-3 py-1.5 font-mono text-on-surface"
                  >
                    {cell || (
                      <span className="text-on-surface-variant/40">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => onPageChange(0)}
            disabled={currentPage === 0}
            className="rounded-md border border-outline-variant px-2 py-1 text-xs text-on-surface-variant transition hover:bg-surface-variant/10 disabled:opacity-30"
          >
            ⟪
          </button>
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 0}
            className="rounded-md border border-outline-variant px-2 py-1 text-xs text-on-surface-variant transition hover:bg-surface-variant/10 disabled:opacity-30"
          >
            ‹
          </button>
          <span className="px-3 py-1 text-xs text-on-surface-variant">
            Page {currentPage + 1} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages - 1}
            className="rounded-md border border-outline-variant px-2 py-1 text-xs text-on-surface-variant transition hover:bg-surface-variant/10 disabled:opacity-30"
          >
            ›
          </button>
          <button
            onClick={() => onPageChange(totalPages - 1)}
            disabled={currentPage >= totalPages - 1}
            className="rounded-md border border-outline-variant px-2 py-1 text-xs text-on-surface-variant transition hover:bg-surface-variant/10 disabled:opacity-30"
          >
            ⟫
          </button>
        </div>
      )}
    </div>
  );
}
