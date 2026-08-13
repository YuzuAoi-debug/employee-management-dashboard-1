import { jsPDF } from "jspdf";
import type { PayrollCloseAuditEvent, PayrollEntry, SalaryAssignment, SalarySlip, TaxDeclaration } from "./payroll";

export type CsvRow = Record<string, string | number | null | undefined>;

function escapeCell(value: CsvRow[string]) {
  const normalized = value == null ? "" : String(value);
  return /[",\n\r]/.test(normalized) ? `"${normalized.replaceAll('"', '""')}"` : normalized;
}

export function createCsv(columns: readonly string[], rows: CsvRow[]) {
  return [columns.join(","), ...rows.map((row) => columns.map((column) => escapeCell(row[column])).join(","))].join("\r\n");
}

export function payrollRunCsv(entries: PayrollEntry[]) {
  return createCsv(
    ["Run code", "Pay period", "Department", "Posting date", "Attendance rate", "Employees", "Gross earnings", "Deductions", "Net payroll", "Status"],
    entries.map((entry) => ({
      "Run code": entry.id,
      "Pay period": entry.payPeriod,
      Department: entry.department,
      "Posting date": entry.postingDate,
      "Attendance rate": `${entry.attendanceRate}%`,
      Employees: entry.employeeCount,
      "Gross earnings": entry.totalEarnings,
      Deductions: entry.totalDeductions,
      "Net payroll": entry.totalEarnings - entry.totalDeductions,
      Status: entry.status,
    })),
  );
}

export function taxDeclarationCsv(declarations: TaxDeclaration[]) {
  return createCsv(
    ["Declaration code", "Employee ID", "Employee", "Fiscal year", "Category", "Declared amount", "Status"],
    declarations.map((declaration) => ({
      "Declaration code": declaration.id,
      "Employee ID": declaration.employeeId,
      Employee: declaration.employeeName,
      "Fiscal year": declaration.fiscalYear,
      Category: declaration.category,
      "Declared amount": declaration.amount,
      Status: declaration.status,
    })),
  );
}

export function csvExportMessage(label: string, state: "preparing" | "completed" | "failed") {
  if (state === "preparing") return `Preparing ${label} CSV…`;
  if (state === "completed") return `${label} CSV downloaded and ready for review.`;
  return `Could not export ${label.toLowerCase()} CSV. Please retry.`;
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(objectUrl);
}

type PdfExportState = "preparing" | "completed" | "failed";
type PdfDocument = jsPDF;

const page = { width: 595.28, height: 841.89, margin: 42, footer: 34 };
const ink = [22, 37, 54] as const;
const fog = [244, 242, 237] as const;
const persimmon = [240, 100, 73] as const;
const muted = [105, 117, 128] as const;
const line = [222, 225, 228] as const;

const roleLabels: Record<PayrollCloseAuditEvent["actorRole"], string> = {
  payroll_ops: "Payroll Ops",
  people_finance: "People Finance",
  finance_controller: "Finance Controller",
  admin: "Administrator",
  user: "System user",
};

const approvalRoleLabels: Record<NonNullable<PayrollEntry["nextApprovalRole"]>, string> = {
  people_finance: "People Finance",
  finance_controller: "Finance Controller",
};

export type PayrollAuditReportData = {
  title: string;
  run: PayrollEntry;
  approvalTiers: NonNullable<PayrollEntry["approvalTiers"]>;
  events: PayrollCloseAuditEvent[];
};

export type EmployeePayrollRecordData = {
  title: string;
  slip: SalarySlip;
  assignment?: SalaryAssignment;
  declarations: TaxDeclaration[];
  payrollRun?: PayrollEntry;
  auditEvents: PayrollCloseAuditEvent[];
};

export function payrollPdfMessage(label: string, state: PdfExportState) {
  if (state === "preparing") return `Preparing ${label} PDF…`;
  if (state === "completed") return `${label} PDF downloaded and ready for review.`;
  return `Could not export ${label.toLowerCase()} PDF. Please retry.`;
}

export function createPayrollAuditReportData(entry: PayrollEntry, events: PayrollCloseAuditEvent[]): PayrollAuditReportData {
  return {
    title: `Payroll close report · ${entry.payPeriod}`,
    run: entry,
    approvalTiers: [...(entry.approvalTiers ?? [])].sort((left, right) => left.tier - right.tier),
    events: events
      .filter((event) => event.runCode === entry.id)
      .sort((left, right) => new Date(left.occurredAt).getTime() - new Date(right.occurredAt).getTime()),
  };
}

export function createEmployeePayrollRecordData(
  slip: SalarySlip,
  declarations: TaxDeclaration[],
  assignment?: SalaryAssignment,
  payrollRun?: PayrollEntry,
  auditEvents: PayrollCloseAuditEvent[] = [],
): EmployeePayrollRecordData {
  return {
    title: `Employee payroll record · ${slip.employeeName}`,
    slip,
    assignment,
    declarations: declarations.filter((declaration) => declaration.employeeId === slip.employeeId),
    payrollRun,
    auditEvents: payrollRun
      ? auditEvents
          .filter((event) => event.runCode === payrollRun.id)
          .sort((left, right) => new Date(left.occurredAt).getTime() - new Date(right.occurredAt).getTime())
      : [],
  };
}

function formatMoney(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

function cleanFilename(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function makeDocument(title: string, subject: string) {
  const document = new jsPDF({ unit: "pt", format: "a4", compress: true });
  document.setProperties({ title, subject, author: "Civic Ledger", creator: "Employee Management System" });
  return document;
}

function addHeader(document: PdfDocument, eyebrow: string, title: string, subtitle: string) {
  document.setFillColor(...ink);
  document.rect(0, 0, page.width, 104, "F");
  document.setFillColor(...persimmon);
  document.rect(page.margin, 29, 52, 3, "F");
  document.setTextColor(255, 255, 255);
  document.setFont("courier", "bold");
  document.setFontSize(8);
  document.text(eyebrow.toUpperCase(), page.margin, 49);
  document.setFont("helvetica", "bold");
  document.setFontSize(22);
  document.text(title, page.margin, 74);
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.setTextColor(214, 221, 226);
  document.text(subtitle, page.margin, 91);
  return 130;
}

function addSectionHeading(document: PdfDocument, y: number, eyebrow: string, title: string, description?: string) {
  document.setTextColor(...muted);
  document.setFont("courier", "bold");
  document.setFontSize(7.5);
  document.text(eyebrow.toUpperCase(), page.margin, y);
  document.setTextColor(...ink);
  document.setFont("helvetica", "bold");
  document.setFontSize(13);
  document.text(title, page.margin, y + 18);
  if (description) {
    document.setTextColor(...muted);
    document.setFont("helvetica", "normal");
    document.setFontSize(8.5);
    document.text(description, page.margin, y + 32);
  }
  return y + (description ? 49 : 35);
}

function ensureSpace(document: PdfDocument, y: number, height: number, title: string) {
  if (y + height <= page.height - page.footer - 12) return y;
  document.addPage();
  return addHeader(document, "Civic Ledger / Continued", title, "Confidential payroll record · continued");
}

function addKeyValueGrid(document: PdfDocument, y: number, values: Array<{ label: string; value: string }>, title: string) {
  const gap = 10;
  const columnWidth = (page.width - page.margin * 2 - gap) / 2;
  let cursor = y;
  for (let index = 0; index < values.length; index += 2) {
    cursor = ensureSpace(document, cursor, 54, title);
    const row = values.slice(index, index + 2);
    row.forEach((item, column) => {
      const x = page.margin + column * (columnWidth + gap);
      document.setFillColor(...fog);
      document.roundedRect(x, cursor, columnWidth, 44, 7, 7, "F");
      document.setTextColor(...muted);
      document.setFont("courier", "bold");
      document.setFontSize(7);
      document.text(item.label.toUpperCase(), x + 10, cursor + 14);
      document.setTextColor(...ink);
      document.setFont("helvetica", "bold");
      document.setFontSize(10);
      const lines = document.splitTextToSize(item.value, columnWidth - 20);
      document.text(lines.slice(0, 2), x + 10, cursor + 30);
    });
    cursor += 54;
  }
  return cursor;
}

function addRule(document: PdfDocument, y: number) {
  document.setDrawColor(...line);
  document.setLineWidth(0.6);
  document.line(page.margin, y, page.width - page.margin, y);
  return y + 18;
}

function addApprovalTiers(document: PdfDocument, y: number, tiers: NonNullable<PayrollEntry["approvalTiers"]>, title: string) {
  if (!tiers.length) {
    y = ensureSpace(document, y, 38, title);
    document.setFillColor(...fog);
    document.roundedRect(page.margin, y, page.width - page.margin * 2, 30, 6, 6, "F");
    document.setTextColor(...muted);
    document.setFont("helvetica", "normal");
    document.setFontSize(8.5);
    document.text("No tiered approval request has been recorded for this payroll run.", page.margin + 11, y + 19);
    return y + 42;
  }

  for (const tier of tiers) {
    y = ensureSpace(document, y, 49, title);
    const approved = tier.status === "Approved";
    const rejected = tier.status === "Rejected";
    document.setFillColor(approved ? 217 : rejected ? 252 : 244, approved ? 232 : rejected ? 232 : 234, approved ? 213 : rejected ? 227 : 200);
    document.roundedRect(page.margin, y + 3, 29, 29, 7, 7, "F");
    document.setTextColor(...ink);
    document.setFont("courier", "bold");
    document.setFontSize(8);
    document.text(`T${tier.tier}`, page.margin + 8, y + 21);
    document.setFont("helvetica", "bold");
    document.setFontSize(10);
    document.text(approvalRoleLabels[tier.role], page.margin + 42, y + 15);
    document.setFont("helvetica", "normal");
    document.setTextColor(...muted);
    document.setFontSize(8.5);
    document.text(`Decision: ${tier.status} · ${tier.decidedBy ?? "Awaiting assigned approver"}`, page.margin + 42, y + 29);
    document.setTextColor(...muted);
    document.setFont("courier", "normal");
    document.setFontSize(7);
    document.text(formatDate(tier.decidedAt), page.width - page.margin, y + 20, { align: "right" });
    y += 43;
  }
  return y;
}

function addAuditTimeline(document: PdfDocument, y: number, events: PayrollCloseAuditEvent[], title: string) {
  if (!events.length) {
    y = ensureSpace(document, y, 38, title);
    document.setFillColor(...fog);
    document.roundedRect(page.margin, y, page.width - page.margin * 2, 30, 6, 6, "F");
    document.setTextColor(...muted);
    document.setFont("helvetica", "normal");
    document.setFontSize(8.5);
    document.text("No audit events have been recorded for this payroll run.", page.margin + 11, y + 19);
    return y + 42;
  }

  events.forEach((event, index) => {
    document.setFont("helvetica", "normal");
    document.setFontSize(8.5);
    const detailLines = document.splitTextToSize(event.detail, page.width - page.margin * 2 - 57);
    const entryHeight = Math.max(60, 39 + detailLines.length * 10);
    y = ensureSpace(document, y, entryHeight + 10, title);
    const markerLabel = event.tierLevel ? `T${event.tierLevel}` : "•";
    document.setFillColor(...fog);
    document.roundedRect(page.margin, y + 2, 31, 31, 8, 8, "F");
    document.setTextColor(...ink);
    document.setFont("courier", "bold");
    document.setFontSize(8);
    document.text(markerLabel, page.margin + 10, y + 21);
    if (index < events.length - 1) {
      document.setDrawColor(...line);
      document.line(page.margin + 15.5, y + 36, page.margin + 15.5, y + entryHeight + 2);
    }
    const textX = page.margin + 45;
    document.setTextColor(...ink);
    document.setFont("helvetica", "bold");
    document.setFontSize(10);
    document.text(event.title, textX, y + 13);
    document.setTextColor(...muted);
    document.setFont("helvetica", "normal");
    document.setFontSize(8.5);
    document.text(detailLines, textX, y + 28);
    document.setFont("courier", "normal");
    document.setFontSize(7);
    document.text(`${event.actorName} · ${roleLabels[event.actorRole]} · ${formatDate(event.occurredAt)}`, textX, y + 28 + detailLines.length * 10 + 12);
    y += entryHeight + 7;
  });
  return y;
}

function addFooter(document: PdfDocument) {
  const count = document.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= count; pageNumber += 1) {
    document.setPage(pageNumber);
    document.setDrawColor(...line);
    document.line(page.margin, page.height - page.footer, page.width - page.margin, page.height - page.footer);
    document.setFont("courier", "normal");
    document.setFontSize(7);
    document.setTextColor(...muted);
    document.text("CIVIC LEDGER · CONFIDENTIAL PAYROLL RECORD", page.margin, page.height - 19);
    document.text(`PAGE ${pageNumber} OF ${count}`, page.width - page.margin, page.height - 19, { align: "right" });
  }
}

export function generatePayrollAuditPdf(entry: PayrollEntry, events: PayrollCloseAuditEvent[]) {
  const report = createPayrollAuditReportData(entry, events);
  const document = makeDocument(report.title, `Approval audit for payroll run ${entry.id}`);
  let y = addHeader(document, "Civic Ledger / Payroll Operations", "Payroll close report", `${entry.payPeriod} · ${entry.id}`);
  y = addSectionHeading(document, y, "Run profile", "A controlled payroll close", "The complete recorded approval trail for this payroll run.");
  y = addKeyValueGrid(document, y, [
    { label: "Run code", value: entry.id },
    { label: "Current status", value: entry.status },
    { label: "Pay period", value: entry.payPeriod },
    { label: "Posting date", value: entry.postingDate },
    { label: "Department", value: entry.department },
    { label: "Employees", value: String(entry.employeeCount) },
    { label: "Attendance rate", value: `${entry.attendanceRate}%` },
    { label: "Net payroll", value: formatMoney(entry.totalEarnings - entry.totalDeductions) },
  ], "Payroll close report");
  y = addRule(document, y);
  y = addSectionHeading(document, y, "Authorization", "Approval tiers", "Each decision is enforced in sequence by the persisted approver role.");
  y = addApprovalTiers(document, y, report.approvalTiers, "Payroll close report");
  y = addRule(document, y);
  y = addSectionHeading(document, y, "Control trail", "Closing audit timeline", "Requests, decisions, and posting events are shown in chronological order.");
  addAuditTimeline(document, y, report.events, "Payroll close report");
  addFooter(document);
  return document;
}

export function generateEmployeePayrollPdf(
  slip: SalarySlip,
  declarations: TaxDeclaration[],
  assignment?: SalaryAssignment,
  payrollRun?: PayrollEntry,
  auditEvents: PayrollCloseAuditEvent[] = [],
) {
  const record = createEmployeePayrollRecordData(slip, declarations, assignment, payrollRun, auditEvents);
  const document = makeDocument(record.title, `Employee payroll record for ${slip.employeeId}`);
  let y = addHeader(document, "Civic Ledger / Employee Statement", "Employee payroll record", `${slip.employeeName} · ${slip.payPeriod}`);
  y = addSectionHeading(document, y, "Employee profile", "Statement holder", "A salary-statement record with its associated payroll control information.");
  y = addKeyValueGrid(document, y, [
    { label: "Employee", value: slip.employeeName },
    { label: "Employee ID", value: slip.employeeId },
    { label: "Department", value: slip.department },
    { label: "Pay period", value: slip.payPeriod },
    { label: "Salary structure", value: assignment?.structureName ?? "No active assignment recorded" },
    { label: "Structure effective", value: assignment?.effectiveDate ?? "Not recorded" },
  ], "Employee payroll record");
  y = addRule(document, y);
  y = addSectionHeading(document, y, "Pay statement", "Earnings and deductions", "Amounts are presented in the payroll statement currency.");
  y = addKeyValueGrid(document, y, [
    { label: "Base pay", value: formatMoney(slip.basePay, assignment?.currency) },
    { label: "Allowances", value: formatMoney(slip.allowances, assignment?.currency) },
    { label: "Gross earnings", value: formatMoney(slip.basePay + slip.allowances, assignment?.currency) },
    { label: "Deductions", value: formatMoney(slip.deductions, assignment?.currency) },
    { label: "Net payable", value: formatMoney(slip.netPay, assignment?.currency) },
    { label: "Attendance days", value: String(slip.attendanceDays) },
  ], "Employee payroll record");
  y = addRule(document, y);
  y = addSectionHeading(document, y, "Payroll control", "Associated approval record", payrollRun ? `Run ${payrollRun.id} was used as the matching payroll control record.` : "No matching payroll control record was found for this statement.");
  if (payrollRun) {
    y = addKeyValueGrid(document, y, [
      { label: "Run code", value: payrollRun.id },
      { label: "Run status", value: payrollRun.status },
      { label: "Approval status", value: payrollRun.approvalStatus ?? "Not requested" },
      { label: "Attendance rate", value: `${payrollRun.attendanceRate}%` },
    ], "Employee payroll record");
    y = addApprovalTiers(document, y, payrollRun.approvalTiers ?? [], "Employee payroll record");
  } else {
    y = addAuditTimeline(document, y, [], "Employee payroll record");
  }
  y = addRule(document, y);
  y = addSectionHeading(document, y, "Tax declarations", "Employee declaration summary", "Current persisted declarations are included for payroll-review context.");
  if (!record.declarations.length) {
    y = addAuditTimeline(document, y, [], "Employee payroll record");
  } else {
    for (const declaration of record.declarations) {
      y = ensureSpace(document, y, 43, "Employee payroll record");
      document.setFillColor(...fog);
      document.roundedRect(page.margin, y, page.width - page.margin * 2, 35, 6, 6, "F");
      document.setTextColor(...ink);
      document.setFont("helvetica", "bold");
      document.setFontSize(9.5);
      document.text(declaration.category, page.margin + 11, y + 14);
      document.setTextColor(...muted);
      document.setFont("courier", "normal");
      document.setFontSize(7.5);
      document.text(`${declaration.fiscalYear} · ${declaration.status}`, page.margin + 11, y + 27);
      document.setTextColor(...ink);
      document.setFont("helvetica", "bold");
      document.setFontSize(9.5);
      document.text(formatMoney(declaration.amount, assignment?.currency), page.width - page.margin - 11, y + 20, { align: "right" });
      y += 43;
    }
  }
  if (record.auditEvents.length) {
    y = addRule(document, y);
    y = addSectionHeading(document, y, "Payroll control trail", "Associated audit events", "Events from the matching payroll close are retained for employee-record review.");
    addAuditTimeline(document, y, record.auditEvents, "Employee payroll record");
  }
  addFooter(document);
  return document;
}

export function payrollAuditPdfFilename(entry: PayrollEntry) {
  return `${cleanFilename(entry.id)}-close-audit.pdf`;
}

export function employeePayrollPdfFilename(slip: SalarySlip) {
  return `${cleanFilename(slip.employeeId)}-${cleanFilename(slip.payPeriod)}-payroll-record.pdf`;
}

export function downloadPdf(filename: string, document: PdfDocument) {
  document.save(filename);
}

export async function executePdfExport({
  filename,
  label,
  createDocument,
  onStatus,
  download = downloadPdf,
}: {
  filename: string;
  label: string;
  createDocument: () => PdfDocument;
  onStatus: (status: PdfExportState) => void;
  download?: (filename: string, document: PdfDocument) => void;
}) {
  onStatus("preparing");
  try {
    const document = createDocument();
    download(filename, document);
    onStatus("completed");
    return document;
  } catch (error) {
    onStatus("failed");
    throw error instanceof Error ? error : new Error(`Could not export ${label.toLowerCase()} PDF.`);
  }
}
