"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T, index: number) => React.ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
  hideOnMobile?: boolean;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T, index: number) => string;
  pageSize?: number;
  emptyMessage?: string;
  mobileCardRender?: (row: T, index: number) => React.ReactNode;
  ariaLabel?: string;
  caption?: string;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  pageSize = 10,
  emptyMessage = "No records found",
  mobileCardRender,
  ariaLabel = "Data table",
  caption,
  className = "",
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const currentData = data.slice(startIndex, startIndex + pageSize);

  const handlePrev = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const handleNext = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
  };

  if (data.length === 0) {
    return (
      <div className="bg-surface rounded-2xl border border-border p-12 text-center shadow-soft">
        <div className="w-12 h-12 rounded-full bg-surface-soft border border-icon-circle-border flex items-center justify-center text-text-muted mx-auto mb-3">
          <Inbox className="w-6 h-6 stroke-[1.6]" />
        </div>
        <p className="text-sm font-semibold text-text-muted">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Mobile Card View Fallback */}
      {mobileCardRender && (
        <div className="md:hidden space-y-3">
          {currentData.map((row, idx) => (
            <div
              key={keyExtractor(row, startIndex + idx)}
              className="bg-surface rounded-2xl border border-border p-4 shadow-soft animate-in fade-in duration-150"
            >
              {mobileCardRender(row, startIndex + idx)}
            </div>
          ))}
        </div>
      )}

      {/* Desktop / Standard Table View */}
      <div
        className={`${
          mobileCardRender ? "hidden md:block" : ""
        } bg-surface rounded-2xl border border-border shadow-soft overflow-hidden`}
      >
        <div className="overflow-x-auto">
          <table
            aria-label={ariaLabel}
            className="w-full text-left border-collapse text-sm"
          >
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead className="sticky top-0 bg-surface-soft border-b border-border z-10">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`py-3.5 px-4 sm:px-6 font-bold text-xs uppercase tracking-wider text-navy ${
                      col.align === "center"
                        ? "text-center"
                        : col.align === "right"
                        ? "text-right"
                        : "text-left"
                    } ${col.hideOnMobile ? "hidden sm:table-cell" : ""} ${
                      col.className || ""
                    }`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {currentData.map((row, index) => (
                <tr
                  key={keyExtractor(row, startIndex + index)}
                  className="transition-colors hover:bg-surface-soft/80 group animate-in fade-in duration-200"
                >
                  {columns.map((col) => {
                    const rowRecord = row as Record<string, unknown>;
                    const cellValue = rowRecord[col.key];

                    return (
                      <td
                        key={col.key}
                        className={`py-4 px-4 sm:px-6 text-text-body font-medium align-middle ${
                          col.align === "center"
                            ? "text-center"
                            : col.align === "right"
                            ? "text-right"
                            : "text-left"
                        } ${col.hideOnMobile ? "hidden sm:table-cell" : ""} ${
                          col.className || ""
                        }`}
                      >
                        {col.render
                          ? col.render(row, startIndex + index)
                          : cellValue !== undefined && cellValue !== null
                          ? String(cellValue)
                          : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="px-4 sm:px-6 py-3.5 border-t border-border bg-surface flex items-center justify-between gap-4">
            <div className="text-xs text-text-muted font-medium">
              Showing{" "}
              <span className="font-bold text-navy">
                {startIndex + 1}
              </span>{" "}
              to{" "}
              <span className="font-bold text-navy">
                {Math.min(startIndex + pageSize, data.length)}
              </span>{" "}
              of <span className="font-bold text-navy">{data.length}</span> entries
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-body hover:bg-surface-soft hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Previous</span>
              </button>

              <span className="text-xs font-bold text-navy px-2">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                onClick={handleNext}
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-body hover:bg-surface-soft hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
