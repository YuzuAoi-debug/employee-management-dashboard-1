/**
 * Civic Ledger visual reminder: profile details should feel like a focused
 * record review, with strong metadata hierarchy and no competing ornament.
 */

import { ArrowUpRight, Mail, X } from "lucide-react";
import type { Employee } from "@/data/dashboard";
import { StatusPill } from "@/components/StatusPill";

type EmployeeDrawerProps = {
  employee: Employee | null;
  onClose: () => void;
};

export function EmployeeDrawer({ employee, onClose }: EmployeeDrawerProps) {
  return (
    <>
      <button className={`fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px] transition-opacity ${employee ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={onClose} aria-label="Close employee details" />
      <aside className={`fixed inset-y-0 right-0 z-50 w-full max-w-[390px] border-l border-line bg-white px-6 py-7 shadow-[-20px_0_60px_rgba(22,37,54,0.14)] transition-transform duration-300 ease-out ${employee ? "translate-x-0" : "translate-x-full"}`} aria-label="Employee profile details">
        {employee && <>
          <div className="flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/35">Employee profile</span><button className="rounded-lg p-2 text-ink/45 hover:bg-fog hover:text-ink" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="mt-10 flex items-start gap-4"><span className="grid h-16 w-16 place-items-center rounded-2xl bg-butter font-display text-[20px] font-semibold text-ink">{employee.initials}</span><div><h2 className="font-display text-[23px] font-semibold tracking-[-0.05em] text-ink">{employee.name}</h2><p className="mt-1 text-[12px] text-ink/50">{employee.role}</p><div className="mt-3"><StatusPill status={employee.status} /></div></div></div>
          <div className="mt-10 grid grid-cols-2 gap-3"><div className="rounded-xl bg-fog p-3"><span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">Department</span><p className="mt-2 text-[12px] font-medium text-ink">{employee.department}</p></div><div className="rounded-xl bg-fog p-3"><span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">Location</span><p className="mt-2 text-[12px] font-medium text-ink">{employee.location}</p></div><div className="rounded-xl bg-fog p-3"><span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">Work mode</span><p className="mt-2 text-[12px] font-medium text-ink">{employee.workMode}</p></div><div className="rounded-xl bg-fog p-3"><span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">Manager</span><p className="mt-2 truncate text-[12px] font-medium text-ink">{employee.manager}</p></div></div>
          <div className="mt-8 border-t border-line pt-6"><span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/35">Contact</span><a href={`mailto:${employee.email}`} className="mt-4 flex items-center gap-3 text-[12px] text-ink/65 hover:text-persimmon"><Mail className="h-4 w-4 text-ink/35" />{employee.email}</a></div>
          <div className="mt-8 border-t border-line pt-6"><span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/35">Lifecycle</span><div className="mt-4 flex items-center justify-between text-[12px]"><span className="text-ink/50">Joined Northstar</span><span className="font-mono text-[10px] text-ink/65">{employee.joined}</span></div><div className="mt-3 flex items-center justify-between text-[12px]"><span className="text-ink/50">Employee ID</span><span className="font-mono text-[10px] text-ink/65">{employee.id}</span></div></div>
          <button className="mt-10 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-[12px] font-semibold text-white transition hover:bg-[#273B50]" onClick={() => window.alert("Profile editing will connect to the employee API.")}>Edit employee record <ArrowUpRight className="h-3.5 w-3.5" /></button>
        </>}
      </aside>
    </>
  );
}
