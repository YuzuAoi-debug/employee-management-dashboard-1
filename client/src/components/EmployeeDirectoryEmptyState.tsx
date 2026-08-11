/**
 * Civic Ledger visual reminder: empty states explain what happened and offer
 * a calm next action; the illustration is supportive, never decorative noise.
 */

import { ArrowRight, RotateCcw } from "lucide-react";

type EmployeeDirectoryEmptyStateProps = {
  query?: string;
  onClearSearch?: () => void;
  onCreateEmployee?: () => void;
};

export function EmployeeDirectoryEmptyState({ query, onClearSearch, onCreateEmployee }: EmployeeDirectoryEmptyStateProps) {
  const hasQuery = Boolean(query?.trim());

  return (
    <div className="flex min-h-[252px] flex-col items-center justify-center px-6 py-12 text-center" role="status" aria-live="polite">
      <img src="/manus-storage/employee-directory-empty-state_bc633f9e.png" alt="" aria-hidden="true" className="h-[94px] w-[141px] object-contain opacity-90" />
      <div className="mt-4 max-w-[330px]">
        <div className="mb-2 flex items-center justify-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/35"><span className="h-[2px] w-6 bg-persimmon" />Record not found</div>
        <h3 className="font-display text-[18px] font-semibold tracking-[-0.04em] text-ink">{hasQuery ? "No employees match that search." : "Your directory is ready for its first record."}</h3>
        <p className="mt-2 text-[11px] leading-relaxed text-ink/45">{hasQuery ? `Try a different name, employee ID, department, or location${query ? ` instead of “${query}”` : ""}.` : "Add a person to begin building your employee workspace."}</p>
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {hasQuery && onClearSearch ? <button onClick={onClearSearch} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-[11px] font-semibold text-ink transition hover:border-ink/20 hover:bg-fog"><RotateCcw className="h-3.5 w-3.5" /> Clear search</button> : null}
        {!hasQuery && onCreateEmployee ? <button onClick={onCreateEmployee} className="flex items-center gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]">Add first employee <ArrowRight className="h-3.5 w-3.5" /></button> : null}
      </div>
    </div>
  );
}
