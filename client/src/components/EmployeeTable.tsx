/**
 * Civic Ledger visual reminder: the employee list is a calm ledger, not a
 * dashboard card collage. Keep row actions close to the person they affect.
 */

import { ArrowUpRight, MoreHorizontal } from "lucide-react";
import type { Employee } from "@/data/dashboard";
import { StatusPill } from "@/components/StatusPill";
import { EmployeeDirectoryEmptyState } from "@/components/EmployeeDirectoryEmptyState";
import { EmployeeTableSkeleton } from "@/components/EmployeeTableSkeleton";

type EmployeeTableProps = {
  employees: Employee[];
  onOpenProfile: (employee: Employee) => void;
  isLoading?: boolean;
  searchQuery?: string;
  onClearSearch?: () => void;
  onCreateEmployee?: () => void;
};

const avatarColors = ["bg-[#E8D7A8]", "bg-[#D9E8D5]", "bg-[#C9D8EA]", "bg-[#FCE8E3]"];

export function EmployeeTable({ employees, onOpenProfile, isLoading = false, searchQuery, onClearSearch, onCreateEmployee }: EmployeeTableProps) {
  if (isLoading) return <EmployeeTableSkeleton />;

  if (employees.length === 0) {
    return <EmployeeDirectoryEmptyState query={searchQuery} onClearSearch={onClearSearch} onCreateEmployee={onCreateEmployee} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <thead>
          <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-ink/35">
            <th className="px-5 py-3 font-mono font-medium">Employee</th>
            <th className="px-4 py-3 font-mono font-medium">Department</th>
            <th className="px-4 py-3 font-mono font-medium">Location</th>
            <th className="px-4 py-3 font-mono font-medium">Status</th>
            <th className="px-4 py-3 font-mono font-medium">Joined</th>
            <th className="px-5 py-3 text-right font-mono font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee, index) => (
            <tr key={employee.id} className="group border-b border-line/70 last:border-0 hover:bg-fog/70">
              <td className="px-5 py-3.5">
                <button className="flex items-center gap-3 text-left" onClick={() => onOpenProfile(employee)}>
                  <span className={`grid h-9 w-9 place-items-center rounded-xl ${avatarColors[index % avatarColors.length]} font-display text-[11px] font-semibold text-ink/80`}>{employee.initials}</span>
                  <span className="min-w-0"><span className="block truncate text-[12px] font-semibold text-ink">{employee.name}</span><span className="mt-0.5 block font-mono text-[10px] text-ink/35">{employee.id}</span></span>
                </button>
              </td>
              <td className="px-4 py-3.5"><span className="block text-[11px] text-ink/72">{employee.department}</span><span className="mt-0.5 block text-[10px] text-ink/35">{employee.role}</span></td>
              <td className="px-4 py-3.5 text-[11px] text-ink/60">{employee.location}</td>
              <td className="px-4 py-3.5"><StatusPill status={employee.status} /></td>
              <td className="px-4 py-3.5 font-mono text-[10px] text-ink/45">{employee.joined}</td>
              <td className="px-5 py-3.5"><div className="flex items-center justify-end gap-1"><button onClick={() => onOpenProfile(employee)} className="grid h-8 w-8 place-items-center rounded-lg text-ink/35 opacity-0 transition group-hover:opacity-100 hover:bg-ink hover:text-white" aria-label={`Open ${employee.name} profile`}><ArrowUpRight className="h-3.5 w-3.5" /></button><button className="grid h-8 w-8 place-items-center rounded-lg text-ink/35 hover:bg-fog hover:text-ink" aria-label={`More options for ${employee.name}`}><MoreHorizontal className="h-4 w-4" /></button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
