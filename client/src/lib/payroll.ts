export const payrollTabs = [
  { id: "dashboard", label: "Dashboard" },
  { id: "salary-structures", label: "Salary Structure" },
  { id: "assignments", label: "Structure Assignment" },
  { id: "payroll-entries", label: "Payroll Entry" },
  { id: "salary-slips", label: "Salary Slip" },
  { id: "tax-slabs", label: "Income Tax Slab" },
  { id: "declarations", label: "Tax Declarations" },
] as const;

export type PayrollTab = (typeof payrollTabs)[number]["id"];

export type SalaryStructure = {
  id: string;
  name: string;
  grade: string;
  basePay: number;
  housingAllowance: number;
  transportAllowance: number;
  employerCost: number;
  status: "Active" | "Draft";
};

export type SalaryAssignment = {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  structureId: string;
  structureName: string;
  basePay: number;
  currency: string;
  effectiveDate: string;
};

export type PayrollEntry = {
  id: string;
  payPeriod: string;
  department: string;
  postingDate: string;
  attendanceRate: number;
  employeeCount: number;
  totalEarnings: number;
  totalDeductions: number;
  status: "Draft" | "Ready" | "Posted";
  approvalStatus?: "Pending" | "Approved" | "Rejected";
  nextApprovalRole?: "people_finance" | "finance_controller" | null;
  approvalTiers?: PayrollApprovalTier[];
};

export type PayrollApprovalTier = { tier: number; role: "people_finance" | "finance_controller"; status: "Pending" | "Approved" | "Rejected"; decidedBy: string | null; decidedAt: string | null };
export type PayrollCloseAuditEvent = { id: string; runCode: string; eventType: string; tierLevel: number | null; title: string; detail: string; actorName: string; actorRole: "payroll_ops" | "people_finance" | "finance_controller" | "admin" | "user"; occurredAt: string };

export type SalarySlip = {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  payPeriod: string;
  basePay: number;
  allowances: number;
  deductions: number;
  netPay: number;
  attendanceDays: number;
};

export type TaxSlab = {
  id: string;
  fiscalYear: string;
  range: string;
  rate: number;
  exemptionLimit: number;
};

export type TaxDeclaration = {
  id: string;
  employeeId: string;
  employeeName: string;
  fiscalYear: string;
  category: string;
  amount: number;
  status: "Submitted" | "Verified" | "Needs evidence";
};

export type SalaryStructureDraft = Pick<SalaryStructure, "name" | "grade" | "basePay" | "housingAllowance" | "transportAllowance">;

export const salaryStructures: SalaryStructure[] = [
  { id: "SS-P5", name: "Product & Engineering — P5", grade: "P5 · IC", basePay: 6200, housingAllowance: 930, transportAllowance: 310, employerCost: 8160, status: "Active" },
  { id: "SS-P4", name: "Professional — P4", grade: "P4 · IC", basePay: 4850, housingAllowance: 730, transportAllowance: 260, employerCost: 6450, status: "Active" },
  { id: "SS-M2", name: "People Leadership — M2", grade: "M2 · Manager", basePay: 7400, housingAllowance: 1110, transportAllowance: 360, employerCost: 9700, status: "Active" },
  { id: "SS-C1", name: "Specialist contractor — C1", grade: "C1 · Contractor", basePay: 3850, housingAllowance: 0, transportAllowance: 180, employerCost: 4350, status: "Draft" },
];

export const salaryAssignments: SalaryAssignment[] = [
  { id: "SA-1024", employeeId: "EMP-1024", employeeName: "Amara Okafor", department: "Design", structureId: "SS-P5", structureName: "Product & Engineering — P5", basePay: 6200, currency: "USD", effectiveDate: "01 Jul 2026" },
  { id: "SA-1019", employeeId: "EMP-1019", employeeName: "Julian Laurent", department: "Engineering", structureId: "SS-P5", structureName: "Product & Engineering — P5", basePay: 6200, currency: "USD", effectiveDate: "01 Jul 2026" },
  { id: "SA-1041", employeeId: "EMP-1041", employeeName: "Priya Menon", department: "People", structureId: "SS-M2", structureName: "People Leadership — M2", basePay: 7400, currency: "USD", effectiveDate: "01 Jul 2026" },
  { id: "SA-1038", employeeId: "EMP-1038", employeeName: "Tobi Adeyemi", department: "Operations", structureId: "SS-P4", structureName: "Professional — P4", basePay: 4850, currency: "USD", effectiveDate: "01 Jun 2026" },
];

export const payrollEntries: PayrollEntry[] = [
  { id: "PR-2026-07", payPeriod: "Jul 2026", department: "All departments", postingDate: "31 Jul 2026", attendanceRate: 97.8, employeeCount: 248, totalEarnings: 1_214_800, totalDeductions: 238_460, status: "Posted" },
  { id: "PR-2026-08", payPeriod: "Aug 2026", department: "All departments", postingDate: "29 Aug 2026", attendanceRate: 98.2, employeeCount: 248, totalEarnings: 1_219_400, totalDeductions: 240_120, status: "Ready" },
  { id: "PR-2026-08-DSN", payPeriod: "Aug 2026", department: "Design", postingDate: "29 Aug 2026", attendanceRate: 99.1, employeeCount: 34, totalEarnings: 176_200, totalDeductions: 34_580, status: "Draft" },
];

export const salarySlips: SalarySlip[] = [
  { id: "SL-1024-08", employeeId: "EMP-1024", employeeName: "Amara Okafor", department: "Design", payPeriod: "Aug 2026", basePay: 6200, allowances: 1240, deductions: 1690, netPay: 5750, attendanceDays: 22 },
  { id: "SL-1019-08", employeeId: "EMP-1019", employeeName: "Julian Laurent", department: "Engineering", payPeriod: "Aug 2026", basePay: 6200, allowances: 1240, deductions: 1690, netPay: 5750, attendanceDays: 22 },
  { id: "SL-1041-08", employeeId: "EMP-1041", employeeName: "Priya Menon", department: "People", payPeriod: "Aug 2026", basePay: 7400, allowances: 1470, deductions: 2105, netPay: 6765, attendanceDays: 21 },
  { id: "SL-1038-08", employeeId: "EMP-1038", employeeName: "Tobi Adeyemi", department: "Operations", payPeriod: "Aug 2026", basePay: 4850, allowances: 990, deductions: 1280, netPay: 4560, attendanceDays: 22 },
];

export const taxSlabs: TaxSlab[] = [
  { id: "TX-1", fiscalYear: "FY 2026", range: "$0 – $12,500", rate: 0, exemptionLimit: 12_500 },
  { id: "TX-2", fiscalYear: "FY 2026", range: "$12,501 – $50,000", rate: 12, exemptionLimit: 3_000 },
  { id: "TX-3", fiscalYear: "FY 2026", range: "$50,001 – $100,000", rate: 22, exemptionLimit: 3_000 },
  { id: "TX-4", fiscalYear: "FY 2026", range: "$100,001+", rate: 30, exemptionLimit: 3_000 },
];

export const taxDeclarations: TaxDeclaration[] = [
  { id: "TD-1024", employeeId: "EMP-1024", employeeName: "Amara Okafor", fiscalYear: "FY 2026", category: "Health insurance", amount: 1200, status: "Verified" },
  { id: "TD-1019", employeeId: "EMP-1019", employeeName: "Julian Laurent", fiscalYear: "FY 2026", category: "Retirement contribution", amount: 2000, status: "Submitted" },
  { id: "TD-1041", employeeId: "EMP-1041", employeeName: "Priya Menon", fiscalYear: "FY 2026", category: "Dependent care", amount: 1650, status: "Needs evidence" },
  { id: "TD-1038", employeeId: "EMP-1038", employeeName: "Tobi Adeyemi", fiscalYear: "FY 2026", category: "Education support", amount: 950, status: "Submitted" },
];

export const currency = (amount: number, code = "USD") => new Intl.NumberFormat("en-US", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(amount);

export function calculateNetPay(basePay: number, allowances: number, deductions: number) {
  return Math.max(0, basePay + allowances - deductions);
}

export function summarizePayroll(entries: PayrollEntry[]) {
  return entries.reduce((summary, entry) => ({
    earnings: summary.earnings + entry.totalEarnings,
    deductions: summary.deductions + entry.totalDeductions,
    net: summary.net + calculateNetPay(entry.totalEarnings, 0, entry.totalDeductions),
    employees: summary.employees + entry.employeeCount,
  }), { earnings: 0, deductions: 0, net: 0, employees: 0 });
}

export function getPayrollTab(value: string | null): PayrollTab {
  return payrollTabs.some((tab) => tab.id === value) ? value as PayrollTab : "dashboard";
}

export function createSalaryStructureFromDraft(draft: SalaryStructureDraft, id: string): SalaryStructure {
  return {
    id,
    name: draft.name.trim(),
    grade: draft.grade,
    basePay: draft.basePay,
    housingAllowance: draft.housingAllowance,
    transportAllowance: draft.transportAllowance,
    employerCost: Math.round((draft.basePay + draft.housingAllowance + draft.transportAllowance) * 1.095),
    status: "Draft",
  };
}

export function replaceSalaryAssignment(assignments: SalaryAssignment[], assignment: SalaryAssignment) {
  return [assignment, ...assignments.filter((item) => item.employeeId !== assignment.employeeId)];
}

export function postPayrollRun(entries: PayrollEntry[], entryId: string) {
  return entries.map((entry) => entry.id === entryId && entry.status === "Ready" ? { ...entry, status: "Posted" as const } : entry);
}

export function verifyTaxDeclaration(declarations: TaxDeclaration[], declarationId: string) {
  return declarations.map((declaration) => declaration.id === declarationId ? { ...declaration, status: "Verified" as const } : declaration);
}

export function getSalarySlipById(slips: SalarySlip[], slipId: string) {
  return slips.find((slip) => slip.id === slipId);
}

export type PayrollWorkspaceState = {
  activeTab: PayrollTab;
  structures: SalaryStructure[];
  assignments: SalaryAssignment[];
  entries: PayrollEntry[];
  declarations: TaxDeclaration[];
  structureDialogOpen: boolean;
  assignmentDialogOpen: boolean;
  slipDialog: SalarySlip | null;
};

export type PayrollWorkspaceAction =
  | { type: "select-tab"; tab: PayrollTab }
  | { type: "set-structure-dialog"; open: boolean }
  | { type: "set-assignment-dialog"; open: boolean }
  | { type: "add-structure"; structure: SalaryStructure }
  | { type: "replace-assignment"; assignment: SalaryAssignment }
  | { type: "add-payroll-run"; entry: PayrollEntry }
  | { type: "post-payroll-run"; entryId: string }
  | { type: "verify-declaration"; declarationId: string }
  | { type: "open-salary-slip"; slip: SalarySlip | null };

export function createPayrollWorkspaceState(activeTab: PayrollTab = "dashboard"): PayrollWorkspaceState {
  return {
    activeTab,
    structures: salaryStructures,
    assignments: salaryAssignments,
    entries: payrollEntries,
    declarations: taxDeclarations,
    structureDialogOpen: false,
    assignmentDialogOpen: false,
    slipDialog: null,
  };
}

export function payrollWorkspaceReducer(state: PayrollWorkspaceState, action: PayrollWorkspaceAction): PayrollWorkspaceState {
  switch (action.type) {
    case "select-tab": return { ...state, activeTab: action.tab };
    case "set-structure-dialog": return { ...state, structureDialogOpen: action.open };
    case "set-assignment-dialog": return { ...state, assignmentDialogOpen: action.open };
    case "add-structure": return { ...state, structures: [action.structure, ...state.structures], structureDialogOpen: false };
    case "replace-assignment": return { ...state, assignments: replaceSalaryAssignment(state.assignments, action.assignment), assignmentDialogOpen: false };
    case "add-payroll-run": return { ...state, entries: [action.entry, ...state.entries], activeTab: "payroll-entries" };
    case "post-payroll-run": return { ...state, entries: postPayrollRun(state.entries, action.entryId) };
    case "verify-declaration": return { ...state, declarations: verifyTaxDeclaration(state.declarations, action.declarationId) };
    case "open-salary-slip": return { ...state, slipDialog: action.slip };
  }
}
