import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  employeeProfiles,
  payrollRunApprovals,
  payrollRuns,
  payrollSalaryAssignments,
  payrollSalarySlips,
  payrollSalaryStructures,
  payrollTaxDeclarations,
  payrollTaxSlabs,
  type PayrollRun,
} from "../drizzle/schema";
import { getDb } from "./db";
import { ensureEmployeeStatusSeeded } from "./employeeStatus";

type StructureInput = { name: string; grade: string; basePay: number; housingAllowance: number; transportAllowance: number };
type AssignmentInput = { employeeId: string; structureId: string; effectiveDate: string };
type RunInput = { payPeriod: string; department: string; postingDate: string; attendanceRate: number; employeeCount: number; totalEarnings: number; totalDeductions: number };

const runStatus = { draft: "Draft", ready: "Ready", posted: "Posted" } as const;
const structureStatus = { draft: "Draft", active: "Active" } as const;
const approvalStatus = { pending: "Pending", approved: "Approved", rejected: "Rejected" } as const;
const declarationStatus = { submitted: "Submitted", verified: "Verified", needs_evidence: "Needs evidence" } as const;

function dateInput(value: string) { return new Date(`${value}T00:00:00.000Z`); }
function displayDate(value: Date) { return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(value); }
function actorName(name?: string | null) { return name?.trim() || "Payroll Ops"; }

async function requireDatabase() {
  const db = await getDb();
  if (!db) throw new Error("Payroll Management database is unavailable");
  return db;
}

function clientStructure(row: typeof payrollSalaryStructures.$inferSelect) {
  return { id: row.structureCode, name: row.name, grade: row.grade, basePay: row.basePay, housingAllowance: row.housingAllowance, transportAllowance: row.transportAllowance, employerCost: row.employerCost, status: structureStatus[row.status] };
}

function clientRun(row: PayrollRun, approval?: typeof payrollRunApprovals.$inferSelect) {
  return { id: row.runCode, payPeriod: row.payPeriod, department: row.department, postingDate: displayDate(row.postingDate), attendanceRate: row.attendanceRate, employeeCount: row.employeeCount, totalEarnings: row.totalEarnings, totalDeductions: row.totalDeductions, status: runStatus[row.status], approvalStatus: approval ? approvalStatus[approval.status] : undefined, approvalId: approval?.approvalCode };
}

export async function ensurePayrollManagementSeeded() {
  await ensureEmployeeStatusSeeded();
  const db = await requireDatabase();
  const existing = await db.select({ id: payrollRuns.id }).from(payrollRuns).limit(1);
  if (existing.length) return;
  const profiles = await db.select().from(employeeProfiles).orderBy(employeeProfiles.name);
  const people = profiles.slice(0, 4);
  if (!people.length) throw new Error("Employee profiles are unavailable for payroll seeding");

  await db.insert(payrollSalaryStructures).values([
    { structureCode: "SS-P5", name: "Product & Engineering — P5", grade: "P5 · IC", basePay: 6200, housingAllowance: 930, transportAllowance: 310, employerCost: 8160, status: "active" },
    { structureCode: "SS-P4", name: "Professional — P4", grade: "P4 · IC", basePay: 4850, housingAllowance: 730, transportAllowance: 260, employerCost: 6450, status: "active" },
    { structureCode: "SS-M2", name: "People Leadership — M2", grade: "M2 · Manager", basePay: 7400, housingAllowance: 1110, transportAllowance: 360, employerCost: 9700, status: "active" },
    { structureCode: "SS-C1", name: "Specialist contractor — C1", grade: "C1 · Contractor", basePay: 3850, housingAllowance: 0, transportAllowance: 180, employerCost: 4350, status: "draft" },
  ]);
  const structures = await db.select().from(payrollSalaryStructures);
  const structure = (code: string) => structures.find(item => item.structureCode === code)!;
  await db.insert(payrollSalaryAssignments).values(people.map((profile, index) => ({ assignmentCode: `SA-SEED-${index + 1}`, employeeProfileId: profile.id, salaryStructureId: structure(index === 0 ? "SS-M2" : index === 1 ? "SS-P5" : "SS-P4").id, effectiveDate: dateInput("2026-07-01"), currency: "USD", status: "active" as const })));

  await db.insert(payrollRuns).values([
    { runCode: "PR-2026-07", payPeriod: "Jul 2026", department: "All departments", postingDate: dateInput("2026-07-31"), attendanceRate: 98, employeeCount: 248, totalEarnings: 1214800, totalDeductions: 238460, status: "posted", createdBy: "Payroll Ops" },
    { runCode: "PR-2026-08", payPeriod: "Aug 2026", department: "All departments", postingDate: dateInput("2026-08-29"), attendanceRate: 98, employeeCount: 248, totalEarnings: 1219400, totalDeductions: 240120, status: "ready", createdBy: "Payroll Ops" },
    { runCode: "PR-2026-08-DSN", payPeriod: "Aug 2026", department: "Design", postingDate: dateInput("2026-08-29"), attendanceRate: 99, employeeCount: 34, totalEarnings: 176200, totalDeductions: 34580, status: "draft", createdBy: "Payroll Ops" },
  ]);
  const runs = await db.select().from(payrollRuns);
  const run = (code: string) => runs.find(item => item.runCode === code)!;
  await db.insert(payrollRunApprovals).values([
    { approvalCode: "PA-2026-07", payrollRunId: run("PR-2026-07").id, status: "approved", requestedBy: "Payroll Ops", decidedBy: "People Finance", decidedAt: dateInput("2026-07-30") },
    { approvalCode: "PA-2026-08", payrollRunId: run("PR-2026-08").id, status: "approved", requestedBy: "Payroll Ops", decidedBy: "People Finance", decidedAt: dateInput("2026-08-28") },
  ]);
  await db.insert(payrollSalarySlips).values(people.map((profile, index) => {
    const basePay = index === 0 ? 7400 : index === 1 ? 6200 : 4850;
    const allowances = Math.round(basePay * 0.2);
    const deductions = Math.round(basePay * 0.27);
    return { slipCode: `SL-${profile.employeeCode}-07`, payrollRunId: run("PR-2026-07").id, employeeProfileId: profile.id, basePay, allowances, deductions, netPay: basePay + allowances - deductions, attendanceDays: 22 };
  }));
  await db.insert(payrollTaxSlabs).values([
    { slabCode: "TX-1", fiscalYear: "FY 2026", incomeRange: "$0 – $12,500", rate: 0, exemptionLimit: 12500 },
    { slabCode: "TX-2", fiscalYear: "FY 2026", incomeRange: "$12,501 – $50,000", rate: 12, exemptionLimit: 3000 },
    { slabCode: "TX-3", fiscalYear: "FY 2026", incomeRange: "$50,001 – $100,000", rate: 22, exemptionLimit: 3000 },
    { slabCode: "TX-4", fiscalYear: "FY 2026", incomeRange: "$100,001+", rate: 30, exemptionLimit: 3000 },
  ]);
  await db.insert(payrollTaxDeclarations).values(people.map((profile, index) => ({ declarationCode: `TD-${profile.employeeCode}`, employeeProfileId: profile.id, fiscalYear: "FY 2026", category: ["Health insurance", "Retirement contribution", "Dependent care", "Education support"][index] ?? "Health insurance", amount: [1200, 2000, 1650, 950][index] ?? 1000, status: (["verified", "submitted", "needs_evidence", "submitted"] as const)[index] ?? "submitted", reviewedBy: index === 0 ? "Payroll Ops" : null, reviewedAt: index === 0 ? dateInput("2026-07-15") : null })));
}

export async function listPayrollWorkspace() {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const [structures, assignments, runs, approvals, slips, slabs, declarations, employees] = await Promise.all([
    db.select().from(payrollSalaryStructures).orderBy(desc(payrollSalaryStructures.createdAt)),
    db.select({ assignment: payrollSalaryAssignments, employee: employeeProfiles, structure: payrollSalaryStructures }).from(payrollSalaryAssignments).innerJoin(employeeProfiles, eq(payrollSalaryAssignments.employeeProfileId, employeeProfiles.id)).innerJoin(payrollSalaryStructures, eq(payrollSalaryAssignments.salaryStructureId, payrollSalaryStructures.id)).where(eq(payrollSalaryAssignments.status, "active")).orderBy(desc(payrollSalaryAssignments.effectiveDate)),
    db.select().from(payrollRuns).orderBy(desc(payrollRuns.postingDate)),
    db.select().from(payrollRunApprovals).orderBy(desc(payrollRunApprovals.requestedAt)),
    db.select({ slip: payrollSalarySlips, employee: employeeProfiles, run: payrollRuns }).from(payrollSalarySlips).innerJoin(employeeProfiles, eq(payrollSalarySlips.employeeProfileId, employeeProfiles.id)).innerJoin(payrollRuns, eq(payrollSalarySlips.payrollRunId, payrollRuns.id)).orderBy(desc(payrollSalarySlips.issuedAt)),
    db.select().from(payrollTaxSlabs).orderBy(payrollTaxSlabs.fiscalYear),
    db.select({ declaration: payrollTaxDeclarations, employee: employeeProfiles }).from(payrollTaxDeclarations).innerJoin(employeeProfiles, eq(payrollTaxDeclarations.employeeProfileId, employeeProfiles.id)).orderBy(desc(payrollTaxDeclarations.createdAt)),
    db.select().from(employeeProfiles).orderBy(employeeProfiles.name),
  ]);
  const approvalByRun = new Map<number, typeof payrollRunApprovals.$inferSelect>();
  approvals.forEach(approval => { if (!approvalByRun.has(approval.payrollRunId)) approvalByRun.set(approval.payrollRunId, approval); });
  return {
    structures: structures.map(clientStructure),
    assignments: assignments.map(row => ({ id: row.assignment.assignmentCode, employeeId: row.employee.employeeCode, employeeName: row.employee.name, department: row.employee.department, structureId: row.structure.structureCode, structureName: row.structure.name, basePay: row.structure.basePay, currency: row.assignment.currency, effectiveDate: displayDate(row.assignment.effectiveDate) })),
    entries: runs.map(run => clientRun(run, approvalByRun.get(run.id))),
    salarySlips: slips.map(row => ({ id: row.slip.slipCode, employeeId: row.employee.employeeCode, employeeName: row.employee.name, department: row.employee.department, payPeriod: row.run.payPeriod, basePay: row.slip.basePay, allowances: row.slip.allowances, deductions: row.slip.deductions, netPay: row.slip.netPay, attendanceDays: row.slip.attendanceDays })),
    taxSlabs: slabs.map(row => ({ id: row.slabCode, fiscalYear: row.fiscalYear, range: row.incomeRange, rate: row.rate, exemptionLimit: row.exemptionLimit })),
    declarations: declarations.map(row => ({ id: row.declaration.declarationCode, employeeId: row.employee.employeeCode, employeeName: row.employee.name, fiscalYear: row.declaration.fiscalYear, category: row.declaration.category, amount: row.declaration.amount, status: declarationStatus[row.declaration.status] })),
    employees: employees.map(profile => ({ id: profile.employeeCode, name: profile.name, department: profile.department })),
  };
}

async function getRun(runCode: string) {
  const db = await requireDatabase();
  const rows = await db.select().from(payrollRuns).where(eq(payrollRuns.runCode, runCode)).limit(1);
  if (!rows[0]) throw new Error("Payroll run was not found");
  return rows[0];
}

export async function createPayrollSalaryStructure(input: StructureInput) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const structureCode = `SS-${nanoid(7).toUpperCase()}`;
  const employerCost = Math.round((input.basePay + input.housingAllowance + input.transportAllowance) * 1.095);
  await db.insert(payrollSalaryStructures).values({ structureCode, ...input, employerCost, status: "draft" });
  const row = (await db.select().from(payrollSalaryStructures).where(eq(payrollSalaryStructures.structureCode, structureCode)).limit(1))[0];
  return clientStructure(row!);
}

export async function assignPayrollSalaryStructure(input: AssignmentInput) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const [profile] = await db.select().from(employeeProfiles).where(eq(employeeProfiles.employeeCode, input.employeeId)).limit(1);
  const [structure] = await db.select().from(payrollSalaryStructures).where(eq(payrollSalaryStructures.structureCode, input.structureId)).limit(1);
  if (!profile || !structure) throw new Error("Employee or salary structure was not found");
  await db.update(payrollSalaryAssignments).set({ status: "superseded" }).where(eq(payrollSalaryAssignments.employeeProfileId, profile.id));
  const assignmentCode = `SA-${nanoid(7).toUpperCase()}`;
  await db.insert(payrollSalaryAssignments).values({ assignmentCode, employeeProfileId: profile.id, salaryStructureId: structure.id, effectiveDate: dateInput(input.effectiveDate), currency: "USD", status: "active" });
  return { id: assignmentCode, employeeId: profile.employeeCode, employeeName: profile.name, department: profile.department, structureId: structure.structureCode, structureName: structure.name, basePay: structure.basePay, currency: "USD", effectiveDate: displayDate(dateInput(input.effectiveDate)) };
}

export async function createPayrollRun(input: RunInput, requestedBy?: string | null) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const runCode = `PR-${nanoid(7).toUpperCase()}`;
  await db.insert(payrollRuns).values({ runCode, ...input, postingDate: dateInput(input.postingDate), status: "draft", createdBy: actorName(requestedBy) });
  const row = await getRun(runCode);
  return clientRun(row);
}

export async function requestPayrollRunApproval(runCode: string, requestedBy?: string | null) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const run = await getRun(runCode);
  if (run.status === "posted") throw new Error("Posted payroll runs cannot be resubmitted for approval");
  const existing = await db.select().from(payrollRunApprovals).where(eq(payrollRunApprovals.payrollRunId, run.id)).limit(1);
  if (!existing[0]) await db.insert(payrollRunApprovals).values({ approvalCode: `PA-${nanoid(7).toUpperCase()}`, payrollRunId: run.id, status: "pending", requestedBy: actorName(requestedBy) });
  await db.update(payrollRuns).set({ status: "ready" }).where(eq(payrollRuns.id, run.id));
  return { runCode, approvalStatus: "Pending" as const };
}

export async function decidePayrollRunApproval(runCode: string, decision: "Approved" | "Rejected", decidedBy?: string | null) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const run = await getRun(runCode);
  const rows = await db.select().from(payrollRunApprovals).where(eq(payrollRunApprovals.payrollRunId, run.id)).orderBy(desc(payrollRunApprovals.requestedAt)).limit(1);
  const approval = rows[0];
  if (!approval) throw new Error("Payroll approval was not requested");
  const target = decision === "Approved" ? "approved" : "rejected";
  if (approval.status === target) return { runCode, status: decision };
  if (approval.status !== "pending") throw new Error("Only pending payroll approvals can be decided");
  await db.update(payrollRunApprovals).set({ status: target, decidedBy: actorName(decidedBy), decidedAt: new Date() }).where(eq(payrollRunApprovals.id, approval.id));
  await db.update(payrollRuns).set({ status: decision === "Approved" ? "ready" : "draft" }).where(eq(payrollRuns.id, run.id));
  return { runCode, status: decision };
}

export async function postPayrollRun(runCode: string, postedBy?: string | null) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const run = await getRun(runCode);
  if (run.status === "posted") return clientRun(run);
  const approvals = await db.select().from(payrollRunApprovals).where(eq(payrollRunApprovals.payrollRunId, run.id)).orderBy(desc(payrollRunApprovals.requestedAt)).limit(1);
  if (run.status !== "ready" || approvals[0]?.status !== "approved") throw new Error("An approved ready payroll run is required before posting");
  await db.update(payrollRuns).set({ status: "posted", createdBy: actorName(postedBy) }).where(eq(payrollRuns.id, run.id));
  const existingSlips = await db.select({ id: payrollSalarySlips.id }).from(payrollSalarySlips).where(eq(payrollSalarySlips.payrollRunId, run.id)).limit(1);
  if (!existingSlips.length) {
    const rows = await db.select({ assignment: payrollSalaryAssignments, structure: payrollSalaryStructures }).from(payrollSalaryAssignments).innerJoin(payrollSalaryStructures, eq(payrollSalaryAssignments.salaryStructureId, payrollSalaryStructures.id)).where(eq(payrollSalaryAssignments.status, "active"));
    if (rows.length) await db.insert(payrollSalarySlips).values(rows.map(row => {
      const allowances = row.structure.housingAllowance + row.structure.transportAllowance;
      const deductions = Math.round((row.structure.basePay + allowances) * 0.18);
      return { slipCode: `SL-${run.runCode}-${row.assignment.employeeProfileId}`, payrollRunId: run.id, employeeProfileId: row.assignment.employeeProfileId, basePay: row.structure.basePay, allowances, deductions, netPay: row.structure.basePay + allowances - deductions, attendanceDays: 22 };
    }));
  }
  const updated = await getRun(runCode);
  return clientRun(updated, approvals[0]);
}

export async function verifyPayrollTaxDeclaration(declarationCode: string, reviewedBy?: string | null) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const rows = await db.select().from(payrollTaxDeclarations).where(eq(payrollTaxDeclarations.declarationCode, declarationCode)).limit(1);
  const declaration = rows[0];
  if (!declaration) throw new Error("Tax declaration was not found");
  if (declaration.status === "verified") return { declarationCode, status: "Verified" as const };
  await db.update(payrollTaxDeclarations).set({ status: "verified", reviewedBy: actorName(reviewedBy), reviewedAt: new Date() }).where(eq(payrollTaxDeclarations.id, declaration.id));
  return { declarationCode, status: "Verified" as const };
}
