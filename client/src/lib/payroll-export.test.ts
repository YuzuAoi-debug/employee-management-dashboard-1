import { describe, expect, it } from "vitest";
import { createCsv, csvExportMessage, payrollRunCsv, taxDeclarationCsv } from "./payroll-export";

describe("payroll CSV exports", () => {
  it("serializes payroll runs with their operational columns and net-pay calculation", () => {
    const csv = payrollRunCsv([{
      id: "PR-1",
      payPeriod: "Aug 2026",
      department: "People, Finance",
      postingDate: "Aug 29, 2026",
      attendanceRate: 98,
      employeeCount: 4,
      totalEarnings: 24000,
      totalDeductions: 5200,
      status: "Posted",
    }]);

    expect(csv).toContain("Run code,Pay period,Department");
    expect(csv).toContain("PR-1,Aug 2026,\"People, Finance\"");
    expect(csv).toContain("18800,Posted");
  });

  it("serializes tax declarations and safely escapes CSV punctuation", () => {
    const csv = taxDeclarationCsv([{
      id: "TD-1",
      employeeId: "EMP-1",
      employeeName: "Alex \"River\" Chen",
      fiscalYear: "FY 2026",
      category: "Dependent care, verified",
      amount: 1650,
      status: "Verified",
    }]);

    expect(csv).toContain("\"Alex \"\"River\"\" Chen\"");
    expect(csv).toContain("\"Dependent care, verified\"");
    expect(createCsv(["Detail"], [{ Detail: "Line one\nLine two" }])).toContain("\"Line one\nLine two\"");
  });

  it("provides clear progress, completion, and failure messages for CSV downloads", () => {
    expect(csvExportMessage("Payroll runs", "preparing")).toBe("Preparing Payroll runs CSV…");
    expect(csvExportMessage("Tax declarations", "completed")).toBe("Tax declarations CSV downloaded and ready for review.");
    expect(csvExportMessage("Payroll runs", "failed")).toBe("Could not export payroll runs CSV. Please retry.");
  });
});
