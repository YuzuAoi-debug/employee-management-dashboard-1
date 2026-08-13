// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DensityProvider } from "@/contexts/DensityContext";
import type { PayrollEntry, SalarySlip } from "@/lib/payroll";
import { SalarySlipsTab, TieredPayrollEntriesTab } from "./PayrollManagement";

const entry: PayrollEntry = {
  id: "PR-2026-08",
  payPeriod: "Aug 2026",
  department: "All departments",
  postingDate: "2026-08-29",
  attendanceRate: 98.2,
  employeeCount: 248,
  totalEarnings: 1_219_400,
  totalDeductions: 240_120,
  status: "Posted",
  approvalStatus: "Approved",
  approvalTiers: [
    { tier: 1, role: "people_finance", status: "Approved", decidedBy: "Amara Okafor", decidedAt: "2026-08-28T10:00:00.000Z" },
    { tier: 2, role: "finance_controller", status: "Approved", decidedBy: "Julian Laurent", decidedAt: "2026-08-28T11:00:00.000Z" },
  ],
};

const slip: SalarySlip = {
  id: "SL-1024-08",
  employeeId: "EMP-1024",
  employeeName: "Amara Okafor",
  department: "Design",
  payPeriod: "Aug 2026",
  basePay: 6_200,
  allowances: 1_240,
  deductions: 1_690,
  netPay: 5_750,
  attendanceDays: 22,
};

function withDensity(children: React.ReactNode) {
  return <DensityProvider>{children}</DensityProvider>;
}

afterEach(cleanup);

describe("payroll PDF action controls", () => {
  it("disables audit downloads during preparation and enables the matching callback once ready", () => {
    let selectedAudit: PayrollEntry | undefined;
    const props = {
      entries: [entry], closeAudit: [], exporting: false, pendingRunCode: undefined,
      onRequestApproval: () => undefined, onDecide: () => undefined, onPost: () => undefined, onExport: () => undefined,
      onExportAudit: (run: PayrollEntry) => { selectedAudit = run; },
    };
    const { rerender } = render(withDensity(<TieredPayrollEntriesTab {...props} auditExporting />));

    const pendingButtons = screen.getAllByRole("button", { name: /preparing/i });
    expect(pendingButtons.length).toBeGreaterThan(0);
    pendingButtons.forEach((button) => expect((button as HTMLButtonElement).disabled).toBe(true));

    rerender(withDensity(<TieredPayrollEntriesTab {...props} auditExporting={false} />));
    fireEvent.click(screen.getAllByRole("button", { name: /pdf audit/i })[0]);
    expect(selectedAudit).toEqual(entry);
  });

  it("disables employee-record downloads during preparation and invokes the selected employee only when ready", () => {
    let selectedSlip: SalarySlip | undefined;
    const props = { slips: [slip], onSelectSlip: () => undefined, onExportRecord: (record: SalarySlip) => { selectedSlip = record; } };
    const { rerender } = render(withDensity(<SalarySlipsTab {...props} recordExporting />));

    const pendingButtons = screen.getAllByRole("button", { name: /preparing/i });
    expect(pendingButtons.length).toBeGreaterThan(0);
    pendingButtons.forEach((button) => expect((button as HTMLButtonElement).disabled).toBe(true));

    rerender(withDensity(<SalarySlipsTab {...props} recordExporting={false} />));
    fireEvent.click(screen.getAllByRole("button", { name: /pdf record/i })[0]);
    expect(selectedSlip).toEqual(slip);
  });
});
