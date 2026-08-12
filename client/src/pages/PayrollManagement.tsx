import { useEffect, useMemo, useReducer, useState } from "react";
import { Calculator, CalendarClock, CheckCircle2, ClipboardCheck, FileText, Landmark, Plus, ReceiptText, Search, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataColumn } from "@/components/DataTable";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { employees } from "@/data/dashboard";
import {
  calculateNetPay,
  createPayrollWorkspaceState,
  createSalaryStructureFromDraft,
  currency,
  getPayrollTab,
  getSalarySlipById,
  payrollEntries as seededPayrollEntries,
  payrollWorkspaceReducer,
  payrollTabs,
  salaryAssignments as seededAssignments,
  salarySlips,
  salaryStructures as seededStructures,
  summarizePayroll,
  taxDeclarations as seededDeclarations,
  taxSlabs,
  type PayrollEntry,
  type PayrollTab,
  type SalaryAssignment,
  type SalarySlip,
  type SalaryStructure,
  type TaxDeclaration,
} from "@/lib/payroll";

const tabIcons: Record<PayrollTab, typeof WalletCards> = {
  dashboard: WalletCards,
  "salary-structures": Calculator,
  assignments: ClipboardCheck,
  "payroll-entries": CalendarClock,
  "salary-slips": ReceiptText,
  "tax-slabs": Landmark,
  declarations: FileText,
};

const baseStructureDraft = { name: "", grade: "P4 · IC", basePay: "4850", housingAllowance: "730", transportAllowance: "260" };

export function PayrollManagement() {
  const [workflow, dispatch] = useReducer(payrollWorkspaceReducer, getPayrollTab(new URLSearchParams(window.location.search).get("tab")), createPayrollWorkspaceState);
  const { activeTab, structures, assignments, entries, declarations, structureDialogOpen, assignmentDialogOpen, slipDialog } = workflow;
  const [structureDraft, setStructureDraft] = useState(baseStructureDraft);
  const [assignmentDraft, setAssignmentDraft] = useState({ employeeId: employees[0]?.id ?? "", structureId: seededStructures[0]?.id ?? "", effectiveDate: "01 Sep 2026" });

  useEffect(() => {
    const syncTab = () => dispatch({ type: "select-tab", tab: getPayrollTab(new URLSearchParams(window.location.search).get("tab")) });
    window.addEventListener("popstate", syncTab);
    return () => window.removeEventListener("popstate", syncTab);
  }, []);

  const selectTab = (tab: PayrollTab) => {
    const next = new URL(window.location.href);
    next.searchParams.set("tab", tab);
    window.history.pushState({}, "", `${next.pathname}${next.search}`);
    dispatch({ type: "select-tab", tab });
  };

  const summary = useMemo(() => summarizePayroll(entries.filter((entry) => entry.status !== "Draft")), [entries]);
  const currentEntry = entries.find((entry) => entry.status === "Ready") ?? entries[0];

  const createStructure = () => {
    const basePay = Number(structureDraft.basePay);
    const housingAllowance = Number(structureDraft.housingAllowance);
    const transportAllowance = Number(structureDraft.transportAllowance);
    if (!structureDraft.name.trim() || [basePay, housingAllowance, transportAllowance].some((amount) => Number.isNaN(amount) || amount < 0)) {
      toast.error("Enter a structure name and valid non-negative amounts.");
      return;
    }
    const structure = createSalaryStructureFromDraft({ name: structureDraft.name, grade: structureDraft.grade, basePay, housingAllowance, transportAllowance }, `SS-${Date.now()}`);
    dispatch({ type: "add-structure", structure });
    setStructureDraft(baseStructureDraft);
    toast.success("Salary structure added as a draft.");
  };

  const createAssignment = () => {
    const employee = employees.find((item) => item.id === assignmentDraft.employeeId);
    const structure = structures.find((item) => item.id === assignmentDraft.structureId);
    if (!employee || !structure || !assignmentDraft.effectiveDate.trim()) {
      toast.error("Choose an employee, salary structure, and effective date.");
      return;
    }
    const assignment: SalaryAssignment = {
      id: `SA-${Date.now()}`,
      employeeId: employee.id,
      employeeName: employee.name,
      department: employee.department,
      structureId: structure.id,
      structureName: structure.name,
      basePay: structure.basePay,
      currency: "USD",
      effectiveDate: assignmentDraft.effectiveDate,
    };
    dispatch({ type: "replace-assignment", assignment });
    toast.success(`${employee.name}'s salary structure was assigned.`);
  };

  const postReadyRun = () => {
    if (!currentEntry || currentEntry.status !== "Ready") {
      toast.info("There is no ready payroll run to post.");
      return;
    }
    dispatch({ type: "post-payroll-run", entryId: currentEntry.id });
    toast.success(`${currentEntry.payPeriod} payroll posted.`, { description: "Salary slips are now available to the employee ledger." });
  };

  const createPayrollRun = () => {
    const entry: PayrollEntry = {
      id: `PR-${Date.now()}`,
      payPeriod: "Sep 2026",
      department: "All departments",
      postingDate: "30 Sep 2026",
      attendanceRate: 100,
      employeeCount: employees.length,
      totalEarnings: 0,
      totalDeductions: 0,
      status: "Draft",
    };
    dispatch({ type: "add-payroll-run", entry });
    toast.success("September payroll run opened as a draft.");
  };

  return <section className="space-y-6">
    <header className="rounded-2xl bg-ink px-5 py-6 text-white shadow-card sm:px-7 sm:py-7">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[9px] uppercase tracking-[0.17em] text-white/45">Payroll ledger / FY26</p>
          <h1 className="mt-3 font-display text-[30px] font-semibold tracking-[-0.06em] sm:text-[34px]">Pay with clarity. Close with confidence.</h1>
          <p className="mt-3 max-w-xl text-[12px] leading-relaxed text-white/60">Salary structures, assignments, payroll runs, pay statements, tax bands, and employee declarations in one controlled operating surface.</p>
        </div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => dispatch({ type: "set-structure-dialog", open: true })} className="inline-flex items-center gap-2 rounded-xl border border-white/18 px-3.5 py-2.5 text-[11px] font-semibold text-white transition hover:bg-white/10"><Plus className="h-3.5 w-3.5" /> Salary structure</button><button type="button" onClick={createPayrollRun} className="inline-flex items-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D]"><CalendarClock className="h-3.5 w-3.5" /> New payroll run</button></div>
      </div>
      <div className="mt-7 flex gap-1 overflow-x-auto border-t border-white/10 pt-4" aria-label="Payroll tabs">
        {payrollTabs.map((tab) => { const Icon = tabIcons[tab.id]; const active = activeTab === tab.id; return <button key={tab.id} type="button" onClick={() => selectTab(tab.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[10px] font-semibold transition ${active ? "bg-white text-ink" : "text-white/58 hover:bg-white/10 hover:text-white"}`}><Icon className="h-3.5 w-3.5" />{tab.label}</button>; })}
      </div>
    </header>

    {activeTab === "dashboard" && <PayrollDashboard summary={summary} currentEntry={currentEntry} structures={structures} declarations={declarations} onOpenRun={() => selectTab("payroll-entries")} onPost={postReadyRun} onOpenDeclarations={() => selectTab("declarations")} />}
    {activeTab === "salary-structures" && <SalaryStructuresTab structures={structures} onCreate={() => dispatch({ type: "set-structure-dialog", open: true })} />}
    {activeTab === "assignments" && <AssignmentsTab assignments={assignments} onAssign={() => dispatch({ type: "set-assignment-dialog", open: true })} />}
    {activeTab === "payroll-entries" && <PayrollEntriesTab entries={entries} onPost={postReadyRun} />}
    {activeTab === "salary-slips" && <SalarySlipsTab onSelectSlip={(slip) => dispatch({ type: "open-salary-slip", slip: getSalarySlipById(salarySlips, slip.id) ?? slip })} />}
    {activeTab === "tax-slabs" && <TaxSlabsTab />}
    {activeTab === "declarations" && <DeclarationsTab declarations={declarations} onVerify={(id) => { dispatch({ type: "verify-declaration", declarationId: id }); toast.success("Declaration marked as verified."); }} />}

    <Dialog open={structureDialogOpen} onOpenChange={(open) => dispatch({ type: "set-structure-dialog", open })}><DialogContent className="max-w-xl bg-white"><DialogHeader><DialogTitle className="font-display text-[24px] tracking-[-0.05em]">Create salary structure</DialogTitle><DialogDescription className="text-[12px] leading-relaxed">Set the fixed monthly components first. The structure is saved as a draft for review before it can be assigned.</DialogDescription></DialogHeader><div className="grid gap-4 py-3 sm:grid-cols-2"><Field label="Structure name" className="sm:col-span-2"><input autoFocus value={structureDraft.name} onChange={(event) => setStructureDraft((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Customer Success — P4" className="field-input" /></Field><Field label="Pay grade"><input value={structureDraft.grade} onChange={(event) => setStructureDraft((current) => ({ ...current, grade: event.target.value }))} className="field-input" /></Field><Field label="Base pay / month"><input inputMode="numeric" value={structureDraft.basePay} onChange={(event) => setStructureDraft((current) => ({ ...current, basePay: event.target.value }))} className="field-input" /></Field><Field label="Housing allowance"><input inputMode="numeric" value={structureDraft.housingAllowance} onChange={(event) => setStructureDraft((current) => ({ ...current, housingAllowance: event.target.value }))} className="field-input" /></Field><Field label="Transport allowance"><input inputMode="numeric" value={structureDraft.transportAllowance} onChange={(event) => setStructureDraft((current) => ({ ...current, transportAllowance: event.target.value }))} className="field-input" /></Field></div><div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" onClick={() => dispatch({ type: "set-structure-dialog", open: false })} className="rounded-xl border border-line px-3.5 py-2 text-[11px] font-semibold text-ink/60 transition hover:border-ink/25 hover:text-ink">Cancel</button><button type="button" onClick={createStructure} className="rounded-xl bg-ink px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-[#273B50]">Save draft</button></div></DialogContent></Dialog>

    <Dialog open={assignmentDialogOpen} onOpenChange={(open) => dispatch({ type: "set-assignment-dialog", open })}><DialogContent className="max-w-xl bg-white"><DialogHeader><DialogTitle className="font-display text-[24px] tracking-[-0.05em]">Assign salary structure</DialogTitle><DialogDescription className="text-[12px] leading-relaxed">An employee can have one current salary structure. Reassigning preserves the new effective date in the payroll ledger.</DialogDescription></DialogHeader><div className="grid gap-4 py-3"><Field label="Employee"><select value={assignmentDraft.employeeId} onChange={(event) => setAssignmentDraft((current) => ({ ...current, employeeId: event.target.value }))} className="field-input">{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.id}</option>)}</select></Field><Field label="Salary structure"><select value={assignmentDraft.structureId} onChange={(event) => setAssignmentDraft((current) => ({ ...current, structureId: event.target.value }))} className="field-input">{structures.map((structure) => <option key={structure.id} value={structure.id}>{structure.name} · {currency(structure.basePay)}</option>)}</select></Field><Field label="Effective date"><input value={assignmentDraft.effectiveDate} onChange={(event) => setAssignmentDraft((current) => ({ ...current, effectiveDate: event.target.value }))} className="field-input" /></Field></div><div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" onClick={() => dispatch({ type: "set-assignment-dialog", open: false })} className="rounded-xl border border-line px-3.5 py-2 text-[11px] font-semibold text-ink/60 transition hover:border-ink/25 hover:text-ink">Cancel</button><button type="button" onClick={createAssignment} className="rounded-xl bg-ink px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-[#273B50]">Assign structure</button></div></DialogContent></Dialog>

    <Dialog open={Boolean(slipDialog)} onOpenChange={(open) => { if (!open) dispatch({ type: "open-salary-slip", slip: null }); }}><DialogContent className="max-w-xl bg-white">{slipDialog && <><DialogHeader><DialogTitle className="font-display text-[24px] tracking-[-0.05em]">Pay statement / {slipDialog.payPeriod}</DialogTitle><DialogDescription className="text-[12px]">{slipDialog.employeeName} · {slipDialog.employeeId} · {slipDialog.department}</DialogDescription></DialogHeader><div className="grid grid-cols-2 gap-3 py-3"><MiniLedger label="Base pay" value={currency(slipDialog.basePay)} /><MiniLedger label="Allowances" value={currency(slipDialog.allowances)} /><MiniLedger label="Deductions" value={`−${currency(slipDialog.deductions)}`} /><MiniLedger label="Attendance" value={`${slipDialog.attendanceDays} days`} /><div className="col-span-2 rounded-xl bg-ink px-4 py-4 text-white"><p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/45">Net payable amount</p><p className="mt-2 font-display text-[28px] font-semibold tracking-[-0.05em]">{currency(slipDialog.netPay)}</p></div></div></>}</DialogContent></Dialog>
  </section>;
}

function PayrollDashboard({ summary, currentEntry, structures, declarations, onOpenRun, onPost, onOpenDeclarations }: { summary: ReturnType<typeof summarizePayroll>; currentEntry?: PayrollEntry; structures: SalaryStructure[]; declarations: TaxDeclaration[]; onOpenRun: () => void; onPost: () => void; onOpenDeclarations: () => void }) {
  const reviewCount = declarations.filter((item) => item.status !== "Verified").length;
  return <div className="space-y-5"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Posted payroll" value={currency(summary.net)} meta="Net payroll to date" accent="mint" /><Metric label="Gross earnings" value={currency(summary.earnings)} meta="Across posted cycles" /><Metric label="Deductions" value={currency(summary.deductions)} meta="Tax + statutory" accent="butter" /><Metric label="Open declarations" value={String(reviewCount).padStart(2, "0")} meta="Need payroll review" accent="coral" /></div><div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/40">Close control</p><h2 className="mt-2 font-display text-[25px] font-semibold tracking-[-0.055em]">{currentEntry?.payPeriod ?? "No payroll run"}</h2><p className="mt-1 text-[12px] text-ink/55">Attendance and payroll components are reconciled before posting.</p></div><StatusBadge value={currentEntry?.status ?? "Draft"} /></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><MiniLedger label="Attendance" value={`${currentEntry?.attendanceRate ?? 0}%`} /><MiniLedger label="Employees" value={String(currentEntry?.employeeCount ?? 0)} /><MiniLedger label="Net to pay" value={currency(calculateNetPay(currentEntry?.totalEarnings ?? 0, 0, currentEntry?.totalDeductions ?? 0))} /></div><div className="mt-6 flex flex-wrap gap-2"><button type="button" onClick={onOpenRun} className="rounded-xl border border-line px-3.5 py-2.5 text-[11px] font-semibold text-ink/65 transition hover:border-ink/25 hover:text-ink">Open payroll entry</button><button type="button" disabled={currentEntry?.status !== "Ready"} onClick={onPost} className="inline-flex items-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D] disabled:cursor-not-allowed disabled:opacity-40"><CheckCircle2 className="h-3.5 w-3.5" /> Post ready run</button></div></section><section className="rounded-2xl bg-[#EAF0E9] p-5 shadow-card sm:p-6"><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/40">Structure health</p><h2 className="mt-3 font-display text-[25px] font-semibold tracking-[-0.055em]">{structures.filter((item) => item.status === "Active").length} active pay bands</h2><div className="mt-6 space-y-2.5">{structures.slice(0, 3).map((structure) => <div key={structure.id} className="rounded-xl bg-white/75 px-3.5 py-3"><div className="flex items-center justify-between gap-3"><p className="text-[11px] font-semibold text-ink">{structure.grade}</p><span className="font-mono text-[9px] text-ink/45">{currency(structure.basePay)}</span></div><p className="mt-1 truncate text-[10px] text-ink/52">{structure.name}</p></div>)}</div></section></div><section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/40">Tax readiness</p><h2 className="mt-2 font-display text-[22px] font-semibold tracking-[-0.055em]">Keep declarations reviewable before close.</h2></div><button type="button" onClick={onOpenDeclarations} className="rounded-xl border border-line px-3 py-2 text-[10px] font-semibold text-ink/60 transition hover:border-ink/25 hover:text-ink">Review declarations</button></div><div className="mt-5 grid gap-2 sm:grid-cols-3"><MiniLedger label="Verified" value={String(declarations.filter((item) => item.status === "Verified").length)} /><MiniLedger label="Submitted" value={String(declarations.filter((item) => item.status === "Submitted").length)} /><MiniLedger label="Evidence needed" value={String(declarations.filter((item) => item.status === "Needs evidence").length)} /></div></section></div>;
}

function SalaryStructuresTab({ structures, onCreate }: { structures: SalaryStructure[]; onCreate: () => void }) {
  const columns: DataColumn<SalaryStructure>[] = [{ id: "structure", label: "Salary structure", sortable: true, sortValue: (row) => row.name, render: (row) => <div><p className="font-semibold text-ink">{row.name}</p><p className="mt-1 font-mono text-[9px] text-ink/38">{row.id} · {row.grade}</p></div> }, { id: "base", label: "Base pay", sortable: true, align: "right", sortValue: (row) => row.basePay, render: (row) => <span className="font-mono text-[10px] text-ink">{currency(row.basePay)}</span> }, { id: "allowances", label: "Fixed allowances", align: "right", render: (row) => <span className="font-mono text-[10px]">{currency(row.housingAllowance + row.transportAllowance)}</span> }, { id: "cost", label: "Employer cost", sortable: true, align: "right", sortValue: (row) => row.employerCost, render: (row) => <span className="font-mono text-[10px]">{currency(row.employerCost)}</span> }, { id: "status", label: "Status", render: (row) => <StatusBadge value={row.status} /> }];
  return <LedgerShell eyebrow="Pay bands" title="Salary structures" description="Define a dependable fixed-pay composition before it enters employee assignment." action={<button type="button" onClick={onCreate} className="inline-flex items-center gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]"><Plus className="h-3.5 w-3.5" /> Add structure</button>}><DataTable rows={structures} columns={columns} getRowId={(row) => row.id} emptyLabel="No salary structures in this ledger." /></LedgerShell>;
}

function AssignmentsTab({ assignments, onAssign }: { assignments: SalaryAssignment[]; onAssign: () => void }) {
  const columns: DataColumn<SalaryAssignment>[] = [{ id: "employee", label: "Employee", sortable: true, sortValue: (row) => row.employeeName, render: (row) => <div><p className="font-semibold text-ink">{row.employeeName}</p><p className="mt-1 font-mono text-[9px] text-ink/38">{row.employeeId} · {row.department}</p></div> }, { id: "structure", label: "Salary structure", sortable: true, sortValue: (row) => row.structureName, render: (row) => <span className="text-[11px] text-ink/72">{row.structureName}</span> }, { id: "base", label: "Base pay", sortable: true, align: "right", sortValue: (row) => row.basePay, render: (row) => <span className="font-mono text-[10px] text-ink">{currency(row.basePay, row.currency)}</span> }, { id: "effective", label: "Effective", sortable: true, sortValue: (row) => row.effectiveDate, render: (row) => <span className="font-mono text-[10px]">{row.effectiveDate}</span> }];
  return <LedgerShell eyebrow="Employee pay" title="Salary structure assignment" description="Maintain one explicit current pay structure for every employee in the payroll run." action={<button type="button" onClick={onAssign} className="inline-flex items-center gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]"><Plus className="h-3.5 w-3.5" /> Assign structure</button>}><DataTable rows={assignments} columns={columns} getRowId={(row) => row.id} emptyLabel="No employee salary assignments found." /></LedgerShell>;
}

function PayrollEntriesTab({ entries, onPost }: { entries: PayrollEntry[]; onPost: () => void }) {
  const columns: DataColumn<PayrollEntry>[] = [{ id: "period", label: "Pay period", sortable: true, sortValue: (row) => row.payPeriod, render: (row) => <div><p className="font-semibold text-ink">{row.payPeriod}</p><p className="mt-1 font-mono text-[9px] text-ink/38">{row.id} · {row.department}</p></div> }, { id: "posting", label: "Posting date", sortable: true, sortValue: (row) => row.postingDate, render: (row) => <span className="font-mono text-[10px]">{row.postingDate}</span> }, { id: "attendance", label: "Attendance", sortable: true, align: "right", sortValue: (row) => row.attendanceRate, render: (row) => <span className="font-mono text-[10px]">{row.attendanceRate}% · {row.employeeCount}</span> }, { id: "net", label: "Net payroll", sortable: true, align: "right", sortValue: (row) => calculateNetPay(row.totalEarnings, 0, row.totalDeductions), render: (row) => <span className="font-mono text-[10px] text-ink">{currency(calculateNetPay(row.totalEarnings, 0, row.totalDeductions))}</span> }, { id: "status", label: "Status", render: (row) => <StatusBadge value={row.status} /> }];
  return <LedgerShell eyebrow="Close register" title="Payroll entry" description="Review attendance, gross earnings, deductions, and payment readiness by payroll run." action={<button type="button" onClick={onPost} className="inline-flex items-center gap-2 rounded-xl bg-persimmon px-3.5 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D]"><CheckCircle2 className="h-3.5 w-3.5" /> Post ready run</button>}><DataTable rows={entries} columns={columns} getRowId={(row) => row.id} emptyLabel="No payroll entries created yet." /></LedgerShell>;
}

function SalarySlipsTab({ onSelectSlip }: { onSelectSlip: (slip: SalarySlip) => void }) {
  const [query, setQuery] = useState("");
  const filtered = salarySlips.filter((slip) => `${slip.employeeName} ${slip.employeeId} ${slip.department}`.toLowerCase().includes(query.trim().toLowerCase()));
  const columns: DataColumn<SalarySlip>[] = [{ id: "employee", label: "Employee", sortable: true, sortValue: (row) => row.employeeName, render: (row) => <div><p className="font-semibold text-ink">{row.employeeName}</p><p className="mt-1 font-mono text-[9px] text-ink/38">{row.employeeId} · {row.department}</p></div> }, { id: "period", label: "Period", sortable: true, sortValue: (row) => row.payPeriod, render: (row) => <span className="font-mono text-[10px]">{row.payPeriod}</span> }, { id: "earnings", label: "Earnings", align: "right", sortValue: (row) => row.basePay + row.allowances, render: (row) => <span className="font-mono text-[10px]">{currency(row.basePay + row.allowances)}</span> }, { id: "deductions", label: "Deductions", align: "right", sortValue: (row) => row.deductions, render: (row) => <span className="font-mono text-[10px]">{currency(row.deductions)}</span> }, { id: "net", label: "Net payable", align: "right", sortable: true, sortValue: (row) => row.netPay, render: (row) => <span className="font-mono text-[10px] text-ink">{currency(row.netPay)}</span> }];
  return <LedgerShell eyebrow="Employee statements" title="Salary slips" description="Open a pay statement to review attendance, itemized earnings, deductions, and net payable amount."><div className="mb-4 flex max-w-sm items-center gap-2 rounded-xl border border-line bg-white px-3"><Search className="h-3.5 w-3.5 text-ink/35" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee or ID" className="h-10 min-w-0 flex-1 bg-transparent text-[11px] text-ink outline-none placeholder:text-ink/35" /></div><DataTable rows={filtered} columns={columns} getRowId={(row) => row.id} onRowClick={onSelectSlip} emptyLabel="No salary slips match this search." /></LedgerShell>;
}

function TaxSlabsTab() {
  const columns: DataColumn<(typeof taxSlabs)[number]>[] = [{ id: "year", label: "Fiscal year", sortable: true, sortValue: (row) => row.fiscalYear, render: (row) => <span className="font-mono text-[10px]">{row.fiscalYear}</span> }, { id: "range", label: "Taxable income range", sortable: true, sortValue: (row) => row.range, render: (row) => <span className="font-semibold text-ink">{row.range}</span> }, { id: "rate", label: "Applicable rate", sortable: true, align: "right", sortValue: (row) => row.rate, render: (row) => <span className="font-mono text-[10px] text-ink">{row.rate}%</span> }, { id: "limit", label: "Exemption limit", align: "right", sortable: true, sortValue: (row) => row.exemptionLimit, render: (row) => <span className="font-mono text-[10px]">{currency(row.exemptionLimit)}</span> }];
  return <LedgerShell eyebrow="Fiscal policy" title="Income tax slab" description="Reference the effective fiscal year, taxable income ranges, applicable rates, and exemption limits."><DataTable rows={taxSlabs} columns={columns} getRowId={(row) => row.id} /></LedgerShell>;
}

function DeclarationsTab({ declarations, onVerify }: { declarations: TaxDeclaration[]; onVerify: (id: string) => void }) {
  const columns: DataColumn<TaxDeclaration>[] = [{ id: "employee", label: "Employee", sortable: true, sortValue: (row) => row.employeeName, render: (row) => <div><p className="font-semibold text-ink">{row.employeeName}</p><p className="mt-1 font-mono text-[9px] text-ink/38">{row.employeeId} · {row.fiscalYear}</p></div> }, { id: "category", label: "Exemption category", sortable: true, sortValue: (row) => row.category, render: (row) => <span className="text-[11px] text-ink/70">{row.category}</span> }, { id: "amount", label: "Declared amount", sortable: true, align: "right", sortValue: (row) => row.amount, render: (row) => <span className="font-mono text-[10px] text-ink">{currency(row.amount)}</span> }, { id: "status", label: "Status", render: (row) => <StatusBadge value={row.status} /> }, { id: "review", label: "", align: "right", render: (row) => row.status !== "Verified" ? <button type="button" onClick={(event) => { event.stopPropagation(); onVerify(row.id); }} className="rounded-lg border border-line px-2.5 py-1.5 text-[9px] font-semibold text-ink/60 transition hover:border-ink/25 hover:text-ink">Verify</button> : <span className="font-mono text-[9px] text-ink/35">Cleared</span> }];
  return <LedgerShell eyebrow="Employee tax" title="Tax exemption declarations" description="Review employee declarations, confirm supporting evidence, and keep exemptions ready for payroll calculation."><DataTable rows={declarations} columns={columns} getRowId={(row) => row.id} emptyLabel="No employee declarations found." /></LedgerShell>;
}

function LedgerShell({ eyebrow, title, description, action, children }: { eyebrow: string; title: string; description: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/40">{eyebrow}</p><h2 className="mt-2 font-display text-[26px] font-semibold tracking-[-0.055em]">{title}</h2><p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-ink/55">{description}</p></div>{action}</div><div className="mt-6">{children}</div></section>;
}

function Metric({ label, value, meta, accent = "fog" }: { label: string; value: string; meta: string; accent?: "fog" | "mint" | "butter" | "coral" }) {
  const backgrounds = { fog: "bg-white", mint: "bg-[#EAF0E9]", butter: "bg-[#F4EAC8]", coral: "bg-[#FCE8E3]" };
  return <div className={`rounded-2xl border border-line p-4 shadow-card ${backgrounds[accent]}`}><p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/40">{label}</p><p className="mt-4 font-display text-[25px] font-semibold tracking-[-0.06em] text-ink">{value}</p><p className="mt-1 text-[10px] text-ink/48">{meta}</p></div>;
}

function MiniLedger({ label, value }: { label: string; value: string }) { return <div className="rounded-xl bg-fog px-3.5 py-3"><p className="font-mono text-[9px] uppercase tracking-[0.13em] text-ink/38">{label}</p><p className="mt-2 font-display text-[19px] font-semibold tracking-[-0.05em] text-ink">{value}</p></div>; }

function StatusBadge({ value }: { value: string }) { const colors = value === "Posted" || value === "Verified" || value === "Active" ? "bg-[#D9E8D5] text-[#326044]" : value === "Ready" || value === "Submitted" ? "bg-[#F4EAC8] text-[#7A6020]" : value === "Needs evidence" ? "bg-[#FCE8E3] text-[#A44633]" : "bg-fog text-ink/58"; return <span className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-semibold ${colors}`}>{value}</span>; }

function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) { return <label className={`grid gap-1.5 ${className}`}><span className="font-mono text-[9px] uppercase tracking-[0.13em] text-ink/42">{label}</span>{children}</label>; }
