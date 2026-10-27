"use client";
import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState } from "./primitives";
export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
}
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  label,
  pageSize = 5,
  preview = false,
  emptyTitle,
  emptyDescription,
}: {
  rows: T[];
  columns: Column<T>[];
  label: string;
  pageSize?: number;
  preview?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const visible = rows.slice(start, start + pageSize);
  return (
    <>
      {rows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div
          className="ad-table-scroll"
          tabIndex={0}
          aria-label={`${label} table, horizontally scrollable`}
        >
          <table className="ad-table" role="table">
            <caption className="sr-only">
              {label}
              {preview ? " — local workspace records" : ""}
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                {columns.map((col) => (
                  <th scope="col" role="columnheader" key={col.key}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visible.map((row) => (
                <tr key={row.id} role="row">
                  {columns.map((col) => (
                    <td key={col.key} role="cell" data-label={col.label}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className="ad-pagination">
        <span>
          {rows.length
            ? `${start + 1}–${Math.min(start + pageSize, rows.length)} of ${rows.length}`
            : "0 records"}
        </span>
        <div>
          <button
            className="ad-icon-button"
            aria-label="Previous page"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            Page {current} of {pages}
          </span>
          <button
            className="ad-icon-button"
            aria-label="Next page"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </footer>
    </>
  );
}
