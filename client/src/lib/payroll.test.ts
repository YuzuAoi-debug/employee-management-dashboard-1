import { describe, expect, it } from "vitest";
import {
  calculateNetPay,
  createPayrollWorkspaceState,
  createSalaryStructureFromDraft,
  getPayrollTab,
  getSalarySlipById,
  payrollEntries,
  payrollWorkspaceReducer,
  postPayrollRun,
  replaceSalaryAssignment,
  salaryAssignments,
  salarySlips,
  summarizePayroll,
  taxDeclarations,
  verifyTaxDeclaration,
} from "./payroll";

describe("payroll helpers", () => {
  it("calculates a non-negative net pay from earnings and deductions", () => {
    expect(calculateNetPay(6200, 1240, 1690)).toBe(5750);
    expect(calculateNetPay(1200, 0, 1600)).toBe(0);
  });

  it("summarizes posted payroll ledger amounts", () => {
    const summary = summarizePayroll([
      { id: "PR-1", payPeriod: "Jul", department: "All", postingDate: "31 Jul", attendanceRate: 98, employeeCount: 4, totalEarnings: 10000, totalDeductions: 2100, status: "Posted" },
      { id: "PR-2", payPeriod: "Aug", department: "All", postingDate: "31 Aug", attendanceRate: 99, employeeCount: 5, totalEarnings: 14000, totalDeductions: 3100, status: "Ready" },
    ]);

    expect(summary).toEqual({ earnings: 24000, deductions: 5200, net: 18800, employees: 9 });
  });

  it("returns the dashboard for an invalid URL tab", () => {
    expect(getPayrollTab("salary-slips")).toBe("salary-slips");
    expect(getPayrollTab("not-a-payroll-tab")).toBe("dashboard");
    expect(getPayrollTab(null)).toBe("dashboard");
  });

  it("creates a draft structure and replaces only the selected employee assignment", () => {
    const structure = createSalaryStructureFromDraft({ name: "  Customer Success — P4 ", grade: "P4 · IC", basePay: 4850, housingAllowance: 730, transportAllowance: 260 }, "SS-CS-P4");
    const replacement = { ...salaryAssignments[0], id: "SA-NEW", structureId: structure.id, structureName: structure.name, basePay: structure.basePay };
    const updatedAssignments = replaceSalaryAssignment(salaryAssignments, replacement);

    expect(structure).toMatchObject({ id: "SS-CS-P4", name: "Customer Success — P4", status: "Draft", employerCost: 6395 });
    expect(updatedAssignments.find((assignment) => assignment.employeeId === replacement.employeeId)).toEqual(replacement);
    expect(updatedAssignments).toHaveLength(salaryAssignments.length);
  });

  it("posts only ready payroll runs, verifies a declaration, and retrieves a selected salary slip", () => {
    const entries = [
      { id: "PR-READY", payPeriod: "Aug", department: "All", postingDate: "29 Aug", attendanceRate: 98, employeeCount: 5, totalEarnings: 20000, totalDeductions: 4000, status: "Ready" as const },
      { id: "PR-DRAFT", payPeriod: "Sep", department: "All", postingDate: "30 Sep", attendanceRate: 100, employeeCount: 5, totalEarnings: 0, totalDeductions: 0, status: "Draft" as const },
    ];
    const posted = postPayrollRun(entries, "PR-READY");
    const verified = verifyTaxDeclaration(taxDeclarations, "TD-1019");

    expect(posted.map((entry) => entry.status)).toEqual(["Posted", "Draft"]);
    expect(verified.find((declaration) => declaration.id === "TD-1019")?.status).toBe("Verified");
    expect(getSalarySlipById(salarySlips, "SL-1024-08")?.employeeName).toBe("Amara Okafor");
  });

  it("preserves interaction-level workspace transitions for dialogs, records, reviews, and pay-statement detail", () => {
    const structure = createSalaryStructureFromDraft({ name: "Field Sales — P3", grade: "P3 · IC", basePay: 3900, housingAllowance: 600, transportAllowance: 220 }, "SS-FS-P3");
    const replacement = { ...salaryAssignments[0], id: "SA-FS-P3", structureId: structure.id, structureName: structure.name, basePay: structure.basePay };
    const newRun = { ...payrollEntries[0], id: "PR-SEP-2026", payPeriod: "Sep 2026", status: "Draft" as const };
    let workspace = createPayrollWorkspaceState();

    workspace = payrollWorkspaceReducer(workspace, { type: "set-structure-dialog", open: true });
    workspace = payrollWorkspaceReducer(workspace, { type: "add-structure", structure });
    workspace = payrollWorkspaceReducer(workspace, { type: "set-assignment-dialog", open: true });
    workspace = payrollWorkspaceReducer(workspace, { type: "replace-assignment", assignment: replacement });
    workspace = payrollWorkspaceReducer(workspace, { type: "add-payroll-run", entry: newRun });
    workspace = payrollWorkspaceReducer(workspace, { type: "post-payroll-run", entryId: "PR-2026-08" });
    workspace = payrollWorkspaceReducer(workspace, { type: "verify-declaration", declarationId: "TD-1019" });
    workspace = payrollWorkspaceReducer(workspace, { type: "open-salary-slip", slip: salarySlips[0] });

    expect(workspace.structureDialogOpen).toBe(false);
    expect(workspace.assignmentDialogOpen).toBe(false);
    expect(workspace.structures[0]).toMatchObject({ id: "SS-FS-P3", status: "Draft" });
    expect(workspace.assignments.find((assignment) => assignment.employeeId === replacement.employeeId)).toMatchObject({ id: "SA-FS-P3", structureId: "SS-FS-P3" });
    expect(workspace.activeTab).toBe("payroll-entries");
    expect(workspace.entries.find((entry) => entry.id === "PR-2026-08")?.status).toBe("Posted");
    expect(workspace.declarations.find((declaration) => declaration.id === "TD-1019")?.status).toBe("Verified");
    expect(workspace.slipDialog?.id).toBe(salarySlips[0].id);
  });
});
