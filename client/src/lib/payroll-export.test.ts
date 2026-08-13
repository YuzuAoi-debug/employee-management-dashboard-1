import { describe, expect, it } from "vitest";
import { createCsv, createEmployeePayrollRecordData, createPayrollAuditReportData, csvExportMessage, executePdfExport, generateEmployeePayrollPdf, generatePayrollAuditPdf, payrollPdfMessage, payrollRunCsv, taxDeclarationCsv } from "./payroll-export";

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

describe("payroll PDF exports", () => {
  const payrollRun = {
    id: "PR-2026-08",
    payPeriod: "Aug 2026",
    department: "All departments",
    postingDate: "2026-08-29",
    attendanceRate: 98.2,
    employeeCount: 24,
    totalEarnings: 121940,
    totalDeductions: 24012,
    status: "Posted" as const,
    approvalStatus: "Approved" as const,
    approvalTiers: [
      { tier: 1, role: "people_finance" as const, status: "Approved" as const, decidedBy: "Nora Patel", decidedAt: "2026-08-28T09:30:00.000Z" },
      { tier: 2, role: "finance_controller" as const, status: "Approved" as const, decidedBy: "Sam Lee", decidedAt: "2026-08-28T11:00:00.000Z" },
    ],
  };
  const closeEvents = [
    { id: "CA-1", runCode: "PR-2026-08", eventType: "requested", tierLevel: 1, title: "Tier review requested", detail: "Payroll Ops submitted the August run for review.", actorName: "Jordan Reyes", actorRole: "payroll_ops" as const, occurredAt: "2026-08-28T08:30:00.000Z" },
    { id: "CA-2", runCode: "PR-2026-08", eventType: "approved", tierLevel: 1, title: "People Finance approved", detail: "Tier one approval is complete.", actorName: "Nora Patel", actorRole: "people_finance" as const, occurredAt: "2026-08-28T09:30:00.000Z" },
    { id: "CA-3", runCode: "PR-2026-08", eventType: "approved", tierLevel: 2, title: "Finance Controller approved", detail: "The close may be posted.", actorName: "Sam Lee", actorRole: "finance_controller" as const, occurredAt: "2026-08-28T11:00:00.000Z" },
    { id: "CA-other", runCode: "PR-2026-07", eventType: "posted", tierLevel: null, title: "Other run", detail: "Not part of the August report.", actorName: "Jordan Reyes", actorRole: "payroll_ops" as const, occurredAt: "2026-07-31T11:00:00.000Z" },
  ];

  it("retains the complete matching audit timeline and produces a populated payroll-close PDF", () => {
    const report = createPayrollAuditReportData(payrollRun, closeEvents);
    const document = generatePayrollAuditPdf(payrollRun, closeEvents);

    expect(report.events.map((event) => event.id)).toEqual(["CA-1", "CA-2", "CA-3"]);
    expect(report.approvalTiers).toHaveLength(2);
    expect(document.output()).toContain("Payroll close report");
    expect(document.getNumberOfPages()).toBeGreaterThan(0);
    expect((document.output("arraybuffer") as ArrayBuffer).byteLength).toBeGreaterThan(1_000);
  });

  it("builds an employee-specific PDF record with pay, assignment, declaration, and associated control details", () => {
    const slip = { id: "SL-1024-08", employeeId: "EMP-1024", employeeName: "Amara Okafor", department: "Design", payPeriod: "Aug 2026", basePay: 6200, allowances: 1240, deductions: 1690, netPay: 5750, attendanceDays: 22 };
    const assignment = { id: "SA-1024", employeeId: "EMP-1024", employeeName: "Amara Okafor", department: "Design", structureId: "SS-P5", structureName: "Product & Engineering — P5", basePay: 6200, currency: "USD", effectiveDate: "2026-07-01" };
    const declarations = [
      { id: "TD-1024", employeeId: "EMP-1024", employeeName: "Amara Okafor", fiscalYear: "FY 2026", category: "Health insurance", amount: 1200, status: "Verified" as const },
      { id: "TD-1001", employeeId: "EMP-1001", employeeName: "Other Employee", fiscalYear: "FY 2026", category: "Retirement", amount: 300, status: "Submitted" as const },
    ];
    const record = createEmployeePayrollRecordData(slip, declarations, assignment, payrollRun, closeEvents);
    const document = generateEmployeePayrollPdf(slip, declarations, assignment, payrollRun, closeEvents);

    expect(record.title).toContain("Amara Okafor");
    expect(record.slip.netPay).toBe(5750);
    expect(record.assignment?.structureName).toBe("Product & Engineering — P5");
    expect(record.declarations).toHaveLength(1);
    expect(record.auditEvents).toHaveLength(3);
    expect(document.output()).toContain("Employee payroll record");
    expect((document.output("arraybuffer") as ArrayBuffer).byteLength).toBeGreaterThan(1_000);
  });

  it("uses clear status copy for PDF download progress and failures", () => {
    expect(payrollPdfMessage("Payroll close audit", "preparing")).toBe("Preparing Payroll close audit PDF…");
    expect(payrollPdfMessage("Employee payroll record", "completed")).toBe("Employee payroll record PDF downloaded and ready for review.");
    expect(payrollPdfMessage("Payroll close audit", "failed")).toBe("Could not export payroll close audit PDF. Please retry.");
  });

  it("reports preparation and completion around a PDF download action", async () => {
    const statuses: string[] = [];
    const document = generatePayrollAuditPdf(payrollRun, closeEvents);
    let downloaded: { filename: string; document: typeof document } | undefined;

    await expect(executePdfExport({
      filename: "august-close-audit.pdf",
      label: "Payroll close audit",
      createDocument: () => document,
      onStatus: (status) => statuses.push(status),
      download: (filename, generatedDocument) => { downloaded = { filename, document: generatedDocument }; },
    })).resolves.toBe(document);

    expect(statuses).toEqual(["preparing", "completed"]);
    expect(downloaded).toEqual({ filename: "august-close-audit.pdf", document });
  });

  it("reports failure and preserves a usable error when a PDF action cannot be created", async () => {
    const statuses: string[] = [];

    await expect(executePdfExport({
      filename: "missing.pdf",
      label: "Employee payroll record",
      createDocument: () => { throw new Error("PDF construction failed"); },
      onStatus: (status) => statuses.push(status),
    })).rejects.toThrow("PDF construction failed");

    expect(statuses).toEqual(["preparing", "failed"]);
  });
});
