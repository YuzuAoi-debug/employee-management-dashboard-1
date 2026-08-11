/**
 * Civic Ledger visual reminder: forms should feel like controlled record
 * edits. Keep inputs generous, labels mono, and the primary action coral.
 */

import { X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { Employee, EmployeeStatus } from "@/data/dashboard";

export type EmployeeDraft = Pick<Employee, "name" | "role" | "department" | "location" | "status">;

type EmployeeFormDialogProps = {
  open: boolean;
  employee: Employee | null;
  onClose: () => void;
  onSave: (draft: EmployeeDraft) => void;
};

const emptyDraft: EmployeeDraft = { name: "", role: "", department: "", location: "", status: "Active" };

export function EmployeeFormDialog({ open, employee, onClose, onSave }: EmployeeFormDialogProps) {
  const [draft, setDraft] = useState<EmployeeDraft>(emptyDraft);

  useEffect(() => {
    if (open) setDraft(employee ? { name: employee.name, role: employee.role, department: employee.department, location: employee.location, status: employee.status } : emptyDraft);
  }, [employee, open]);

  if (!open) return null;

  const update = (field: keyof EmployeeDraft, value: string) => setDraft((current) => ({ ...current, [field]: value } as EmployeeDraft));
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.name.trim() || !draft.role.trim() || !draft.department.trim()) return;
    onSave(draft);
  };

  return <div className="fixed inset-0 z-[70] grid place-items-center bg-ink/35 p-4 backdrop-blur-sm">
    <div role="dialog" aria-modal="true" aria-labelledby="employee-form-title" className="w-full max-w-[520px] rounded-[22px] border border-line bg-white p-6 shadow-[0_24px_80px_rgba(22,37,54,0.2)] sm:p-8">
      <div className="flex items-start justify-between"><div><div className="h-[3px] w-10 bg-persimmon" /><p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/38">Employee record / {employee ? "edit" : "new"}</p><h2 id="employee-form-title" className="mt-2 font-display text-[25px] font-semibold tracking-[-0.05em]">{employee ? "Edit employee" : "Add employee"}</h2></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-ink/45 transition hover:bg-fog hover:text-ink" aria-label="Close form"><X className="h-4 w-4" /></button></div>
      <form className="mt-7 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>{([ ["name", "Full name"], ["role", "Role"], ["department", "Department"], ["location", "Location"] ] as const).map(([field, label]) => <label key={field} className="grid gap-2 text-[11px] font-medium text-ink/68"><span>{label}</span><input required value={draft[field]} onChange={(event) => update(field, event.target.value)} className="rounded-xl border border-line bg-fog px-3 py-2.5 text-[12px] outline-none transition focus:border-ink/30 focus:bg-white" /></label>)}<label className="grid gap-2 text-[11px] font-medium text-ink/68 sm:col-span-2"><span>Status</span><select value={draft.status} onChange={(event) => update("status", event.target.value as EmployeeStatus)} className="rounded-xl border border-line bg-fog px-3 py-2.5 text-[12px] outline-none transition focus:border-ink/30 focus:bg-white"><option>Active</option><option>On leave</option><option>Probation</option><option>Remote</option></select></label><div className="flex justify-end gap-2 pt-3 sm:col-span-2"><button type="button" onClick={onClose} className="rounded-xl border border-line px-4 py-2.5 text-[11px] font-medium text-ink/58 transition hover:border-ink/25 hover:text-ink">Cancel</button><button type="submit" className="rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#F47760]">{employee ? "Save changes" : "Create employee"}</button></div></form>
    </div>
  </div>;
}
