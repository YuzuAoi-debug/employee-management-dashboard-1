import type { PayrollEntry, TaxDeclaration } from "./payroll";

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
