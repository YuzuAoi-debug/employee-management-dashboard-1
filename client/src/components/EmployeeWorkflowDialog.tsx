/**
 * Civic Ledger visual reminder: workflow dialogs should feel like concise
 * operational forms. Keep the decision, effective date, and audit rationale
 * visible without turning the record action into a dense admin wizard.
 */

import { ArrowRightLeft, BriefcaseBusiness, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Employee } from "@/data/dashboard";

export type WorkflowType = "transfer" | "promotion";
export type TransferDraft = { employeeId: string; department: string; location: string; workMode: Employee["workMode"]; effectiveDate: string; reason: string };
export type PromotionDraft = { employeeId: string; role: string; payGrade: string; effectiveDate: string; rationale: string };

type EmployeeWorkflowDialogProps = {
  open: boolean;
  type: WorkflowType;
  employees: Employee[];
  defaultEmployeeId?: string;
  onClose: () => void;
  onTransfer: (draft: TransferDraft) => void;
  onPromote: (draft: PromotionDraft) => void;
};

const blankTransfer: TransferDraft = { employeeId: "", department: "", location: "", workMode: "Hybrid", effectiveDate: "2026-06-24", reason: "" };
const blankPromotion: PromotionDraft = { employeeId: "", role: "", payGrade: "", effectiveDate: "2026-06-24", rationale: "" };
const departmentOptions = ["Design", "Engineering", "People", "Revenue", "Customer Success", "Operations"];
const locationOptions = ["Lagos", "Paris", "Singapore", "Lisbon", "Mexico City", "London", "New York"];

export function EmployeeWorkflowDialog({ open, type, employees, defaultEmployeeId, onClose, onTransfer, onPromote }: EmployeeWorkflowDialogProps) {
  const [transferDraft, setTransferDraft] = useState<TransferDraft>(blankTransfer);
  const [promotionDraft, setPromotionDraft] = useState<PromotionDraft>(blankPromotion);
  const selectedEmployeeId = type === "transfer" ? transferDraft.employeeId : promotionDraft.employeeId;
  const selectedEmployee = employees.find((employee) => employee.id === selectedEmployeeId);
  const roles = useMemo(() => Array.from(new Set(employees.map((employee) => employee.role))), [employees]);

  useEffect(() => {
    if (!open) return;
    const firstId = defaultEmployeeId ?? employees[0]?.id ?? "";
    const employee = employees.find((item) => item.id === firstId);
    setTransferDraft({ ...blankTransfer, employeeId: firstId, department: employee?.department ?? "", location: employee?.location ?? "", workMode: employee?.workMode ?? "Hybrid" });
    setPromotionDraft({ ...blankPromotion, employeeId: firstId, role: employee?.role ?? "", payGrade: employee?.payGrade ?? "" });
  }, [defaultEmployeeId, employees, open]);

  if (!open) return null;

  const updateTransfer = (field: keyof TransferDraft, value: string) => setTransferDraft((current) => ({ ...current, [field]: value } as TransferDraft));
  const updatePromotion = (field: keyof PromotionDraft, value: string) => setPromotionDraft((current) => ({ ...current, [field]: value } as PromotionDraft));
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (type === "transfer") {
      if (!transferDraft.employeeId || !transferDraft.department || !transferDraft.location || !transferDraft.reason.trim()) return;
      onTransfer(transferDraft);
    } else {
      if (!promotionDraft.employeeId || !promotionDraft.role || !promotionDraft.payGrade || !promotionDraft.rationale.trim()) return;
      onPromote(promotionDraft);
    }
  };

  return <div className="fixed inset-0 z-[75] grid place-items-center bg-ink/35 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" aria-labelledby="workflow-title" className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-[22px] border border-line bg-white p-6 shadow-[0_24px_80px_rgba(22,37,54,0.2)] sm:p-8"><div className="flex items-start justify-between"><div><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-butter text-ink">{type === "transfer" ? <ArrowRightLeft className="h-4 w-4" /> : <BriefcaseBusiness className="h-4 w-4" />}</span><span className="h-[3px] w-10 bg-persimmon" /></div><p className="mt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/38">Employee status management / workflow</p><h2 id="workflow-title" className="mt-2 font-display text-[25px] font-semibold tracking-[-0.05em]">{type === "transfer" ? "Transfer employee" : "Promote employee"}</h2><p className="mt-2 max-w-[410px] text-[12px] leading-relaxed text-ink/52">{type === "transfer" ? "Move a person to a new team or work location and keep the effective date and rationale on the record." : "Record the next role and pay-grade step with a clear effective date and promotion rationale."}</p></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-ink/45 transition hover:bg-fog hover:text-ink" aria-label="Close workflow dialog"><X className="h-4 w-4" /></button></div>
    <form className="mt-7 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}><label className="grid gap-2 text-[11px] font-medium text-ink/68 sm:col-span-2"><span>Employee record</span><select required value={selectedEmployeeId} onChange={(event) => { const employee = employees.find((item) => item.id === event.target.value); if (type === "transfer") setTransferDraft((current) => ({ ...current, employeeId: event.target.value, department: employee?.department ?? "", location: employee?.location ?? "", workMode: employee?.workMode ?? "Hybrid" })); else setPromotionDraft((current) => ({ ...current, employeeId: event.target.value, role: employee?.role ?? "", payGrade: employee?.payGrade ?? "" })); }} className="rounded-xl border border-line bg-fog px-3 py-2.5 text-[12px] outline-none transition focus:border-ink/30 focus:bg-white"><option value="" disabled>Select employee</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.id}</option>)}</select>{selectedEmployee && <span className="font-mono text-[9px] text-ink/35">Current: {selectedEmployee.role} · {selectedEmployee.department} · {selectedEmployee.payGrade}</span>}</label>{type === "transfer" ? <><SelectField label="Target department" value={transferDraft.department} options={departmentOptions} onChange={(value) => updateTransfer("department", value)} /><SelectField label="Target location" value={transferDraft.location} options={locationOptions} onChange={(value) => updateTransfer("location", value)} /><SelectField label="Work mode" value={transferDraft.workMode} options={["On-site", "Hybrid", "Remote"]} onChange={(value) => updateTransfer("workMode", value as Employee["workMode"])} /><DateField value={transferDraft.effectiveDate} onChange={(value) => updateTransfer("effectiveDate", value)} /><TextAreaField label="Transfer reason" value={transferDraft.reason} onChange={(value) => updateTransfer("reason", value)} placeholder="e.g. Aligning design coverage to the Lagos product pod." /></> : <><SelectField label="New role" value={promotionDraft.role} options={roles} onChange={(value) => updatePromotion("role", value)} allowCustom /><label className="grid gap-2 text-[11px] font-medium text-ink/68"><span>New pay grade</span><input required value={promotionDraft.payGrade} onChange={(event) => updatePromotion("payGrade", event.target.value)} placeholder="e.g. P5 · IC" className="rounded-xl border border-line bg-fog px-3 py-2.5 text-[12px] outline-none transition focus:border-ink/30 focus:bg-white" /></label><DateField value={promotionDraft.effectiveDate} onChange={(value) => updatePromotion("effectiveDate", value)} /><div className="hidden sm:block" /><TextAreaField label="Promotion rationale" value={promotionDraft.rationale} onChange={(value) => updatePromotion("rationale", value)} placeholder="e.g. Sustained scope expansion and strong cycle results." /></>}<div className="flex justify-end gap-2 pt-3 sm:col-span-2"><button type="button" onClick={onClose} className="rounded-xl border border-line px-4 py-2.5 text-[11px] font-medium text-ink/58 transition hover:border-ink/25 hover:text-ink">Cancel</button><button type="submit" className="rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#F47760]">{type === "transfer" ? "Record transfer" : "Record promotion"}</button></div></form>
  </div></div>;
}

function SelectField({ label, value, options, onChange, allowCustom = false }: { label: string; value: string; options: string[]; onChange: (value: string) => void; allowCustom?: boolean }) { return <label className="grid gap-2 text-[11px] font-medium text-ink/68"><span>{label}</span><select required value={value} onChange={(event) => onChange(event.target.value)} className="rounded-xl border border-line bg-fog px-3 py-2.5 text-[12px] outline-none transition focus:border-ink/30 focus:bg-white"><option value="" disabled>Select {label.toLowerCase()}</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}{allowCustom && <option value="Custom role">Custom role</option>}</select></label>; }
function DateField({ value, onChange }: { value: string; onChange: (value: string) => void }) { return <label className="grid gap-2 text-[11px] font-medium text-ink/68"><span>Effective date</span><input required type="date" value={value} onChange={(event) => onChange(event.target.value)} className="rounded-xl border border-line bg-fog px-3 py-2.5 text-[12px] outline-none transition focus:border-ink/30 focus:bg-white" /></label>; }
function TextAreaField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) { return <label className="grid gap-2 text-[11px] font-medium text-ink/68 sm:col-span-2"><span>{label}</span><textarea required value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={3} className="resize-none rounded-xl border border-line bg-fog px-3 py-2.5 text-[12px] outline-none transition focus:border-ink/30 focus:bg-white" /></label>; }
