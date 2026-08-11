/**
 * Civic Ledger visual reminder: statuses are compact, semantic, and readable;
 * never communicate state by color alone.
 */

import type { EmployeeStatus } from "@/data/dashboard";

const statusStyles: Record<EmployeeStatus, string> = {
  Active: "bg-mint text-[#50715E]",
  "On leave": "bg-butter text-[#8A6C2C]",
  Probation: "bg-[#FCE8E3] text-persimmon",
  Remote: "bg-[#E8EEF6] text-[#526C89]",
};

export function StatusPill({ status }: { status: EmployeeStatus }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium ${statusStyles[status]}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}
