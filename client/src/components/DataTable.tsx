/**
 * Civic Ledger visual reminder: tables are record surfaces. Use calm rows,
 * compact mono metadata, and coral only for action or exception states.
 */

import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useDensity } from "@/contexts/DensityContext";

export type DataColumn<T> = {
  id: string;
  label: string;
  sortable?: boolean;
  align?: "left" | "right";
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  rows: T[];
  columns: DataColumn<T>[];
  getRowId: (row: T) => string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyLabel?: string;
};

export function DataTable<T>({ rows, columns, getRowId, pageSize = 6, onRowClick, emptyLabel = "No records found." }: DataTableProps<T>) {
  const { density } = useDensity();
  const compact = density === "compact";
  const [sortId, setSortId] = useState<string | null>(null);
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const effectivePageSize = compact ? pageSize + 2 : pageSize;

  useEffect(() => setPage(1), [rows.length, sortId, direction, effectivePageSize]);

  const sortedRows = useMemo(() => {
    if (!sortId) return rows;
    const column = columns.find((item) => item.id === sortId);
    if (!column?.sortValue) return rows;
    return [...rows].sort((left, right) => {
      const leftValue = column.sortValue?.(left) ?? "";
      const rightValue = column.sortValue?.(right) ?? "";
      const result = String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: "base" });
      return direction === "asc" ? result : -result;
    });
  }, [columns, direction, rows, sortId]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / effectivePageSize));
  const visibleRows = sortedRows.slice((page - 1) * effectivePageSize, page * effectivePageSize);

  const handleSort = (column: DataColumn<T>) => {
    if (!column.sortable) return;
    if (sortId === column.id) setDirection((current) => current === "asc" ? "desc" : "asc");
    else {
      setSortId(column.id);
      setDirection("asc");
    }
  };

  return <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse text-left">
        <thead className="border-b border-line bg-fog/75">
          <tr>
            {columns.map((column) => {
              const isActive = sortId === column.id;
              const SortIcon = isActive ? (direction === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;
              return <th key={column.id} scope="col" className={`whitespace-nowrap px-4 ${compact ? "py-2.5" : "py-3"} font-mono text-[9px] uppercase tracking-[0.14em] text-ink/38 ${column.align === "right" ? "text-right" : ""}`}>
                {column.sortable ? <button type="button" onClick={() => handleSort(column)} className="inline-flex items-center gap-1.5 transition hover:text-ink"><span>{column.label}</span><SortIcon className="h-3 w-3" /></button> : column.label}
              </th>;
            })}
          </tr>
        </thead>
      <tbody className="divide-y divide-line/80">
          {visibleRows.length === 0 ? <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-[12px] text-ink/42">{emptyLabel}</td></tr> : visibleRows.map((row) => <tr key={getRowId(row)} onClick={() => onRowClick?.(row)} className={`group transition-colors ${onRowClick ? "cursor-pointer hover:bg-fog/65" : ""}`}>{columns.map((column) => <td key={column.id} className={`px-4 ${compact ? "py-2.5" : "py-4"} align-middle text-[11px] text-ink/65 ${column.align === "right" ? "text-right" : ""}`}>{column.render(row)}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
    <div className={`flex items-center justify-between border-t border-line px-4 ${compact ? "py-2" : "py-3"}`}>
      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">{rows.length} records / page {page} of {pageCount}</span>
      <div className="flex items-center gap-1.5"><button type="button" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-line px-2.5 py-1.5 text-[10px] text-ink/55 transition hover:border-ink/25 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35">Previous</button><button type="button" disabled={page === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="rounded-lg border border-line px-2.5 py-1.5 text-[10px] text-ink/55 transition hover:border-ink/25 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35">Next</button></div>
    </div>
  </div>;
}
