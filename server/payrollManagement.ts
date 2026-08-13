import { and, desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  employeeProfiles,
  payrollApproverRoleAssignments,
  payrollCloseAuditEvents,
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
type PayrollActor = { openId?: string | null; name?: string | null; role?: string | null } | string | null | undefined;
type PayrollApproval = typeof payrollRunApprovals.$inferSelect;

const runStatus = { draft: "Draft", ready: "Ready", posted: "Posted" } as const;
const structureStatus = { draft: "Draft", active: "Active" } as const;
const approvalStatus = { pending: "Pending", approved: "Approved", rejected: "Rejected" } as const;
const declarationStatus = { submitted: "Submitted", verified: "Verified", needs_evidence: "Needs evidence" } as const;

function dateInput(value: string) { return new Date(`${value}T00:00:00.000Z`); }
function displayDate(value: Date) { return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(value); }
function actorName(actor?: PayrollActor) { return typeof actor === "string" ? actor.trim() || "Payroll Ops" : actor?.name?.trim() || "Payroll Ops"; }
function actorRole(actor?: PayrollActor) { return typeof actor === "string" ? "payroll_ops" : actor?.role || "payroll_ops"; }
function hasPayrollRole(actor: PayrollActor, role: "payroll_ops" | "people_finance" | "finance_controller") { return actorRole(actor) === "admin" || actorRole(actor) === role; }
const approvalTiers = [{ level: 1, role: "people_finance" as const, label: "People Finance review" }, { level: 2, role: "finance_controller" as const, label: "Finance Controller close" }];

async function requireDatabase() {
  const db = await getDb();
  if (!db) throw new Error("Payroll Management database is unavailable");
  return db;
}

export async function resolvePayrollActor(identity: { openId: string; name?: string | null; role?: string | null }) {
  const db = await requireDatabase();
  const [assignment] = await db.select().from(payrollApproverRoleAssignments).where(and(eq(payrollApproverRoleAssignments.accountOpenId, identity.openId), eq(payrollApproverRoleAssignments.active, 1))).limit(1);
  return { openId: identity.openId, name: identity.name, role: assignment?.payrollRole ?? identity.role ?? "user" };
}

function clientStructure(row: typeof payrollSalaryStructures.$inferSelect) {
  return { id: row.structureCode, name: row.name, grade: row.grade, basePay: row.basePay, housingAllowance: row.housingAllowance, transportAllowance: row.transportAllowance, employerCost: row.employerCost, status: structureStatus[row.status] };
}

function clientRun(row: PayrollRun, approvals: PayrollApproval[] = []) {
  const ordered = [...approvals].sort((a, b) => a.tierLevel - b.tierLevel);
  const current = ordered.find(approval => approval.status === "pending") ?? ordered.at(-1);
  return { id: row.runCode, payPeriod: row.payPeriod, department: row.department, postingDate: displayDate(row.postingDate), attendanceRate: row.attendanceRate, employeeCount: row.employeeCount, totalEarnings: row.totalEarnings, totalDeductions: row.totalDeductions, status: runStatus[row.status], approvalStatus: current ? approvalStatus[current.status] : undefined, approvalId: current?.approvalCode, nextApprovalRole: current?.status === "pending" ? current.requiredRole : undefined, approvalTiers: ordered.map(approval => ({ tier: approval.tierLevel, role: approval.requiredRole, status: approvalStatus[approval.status], decidedBy: approval.decidedBy, decidedAt: approval.decidedAt?.toISOString() ?? null })) };
}

async function addCloseAudit(db: Awaited<ReturnType<typeof requireDatabase>>, input: { payrollRunId: number; eventType: typeof payrollCloseAuditEvents.$inferInsert.eventType; tierLevel?: number | null; title: string; detail: string; actor?: PayrollActor }) {
  await db.insert(payrollCloseAuditEvents).values({ eventCode: `PCA-${nanoid(10).toUpperCase()}`, payrollRunId: input.payrollRunId, eventType: input.eventType, tierLevel: input.tierLevel ?? null, title: input.title, detail: input.detail, actorName: actorName(input.actor), actorRole: actorRole(input.actor) });
}

async function ensurePayrollCloseAuditSeeded(db: Awaited<ReturnType<typeof requireDatabase>>) {
  const [existing] = await db.select({ id: payrollCloseAuditEvents.id }).from(payrollCloseAuditEvents).limit(1);
  if (existing) return;
  const [runs, approvals] = await Promise.all([db.select().from(payrollRuns), db.select().from(payrollRunApprovals)]);
  for (const run of runs) {
    await addCloseAudit(db, { payrollRunId: run.id, eventType: "run_created", title: "Payroll run opened", detail: `${run.payPeriod} payroll run was opened for ${run.department}.`, actor: { name: run.createdBy, role: "payroll_ops" } });
    for (const approval of approvals.filter(item => item.payrollRunId === run.id)) {
      await addCloseAudit(db, { payrollRunId: run.id, eventType: "approval_requested", tierLevel: approval.tierLevel, title: `Tier ${approval.tierLevel} review requested`, detail: `${approval.requiredRole.replace("_", " ")} review was requested.`, actor: { name: approval.requestedBy, role: "payroll_ops" } });
      if (approval.status === "approved") await addCloseAudit(db, { payrollRunId: run.id, eventType: "approval_approved", tierLevel: approval.tierLevel, title: `Tier ${approval.tierLevel} approved`, detail: `${approval.requiredRole.replace("_", " ")} approved this payroll run.`, actor: { name: approval.decidedBy, role: approval.requiredRole } });
    }
    if (run.status === "posted") await addCloseAudit(db, { payrollRunId: run.id, eventType: "run_posted", title: "Payroll run posted", detail: "Payroll close completed and the run was posted.", actor: { name: run.createdBy, role: "finance_controller" } });
  }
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
  const [structures, assignments, runs, approvals, slips, slabs, declarations, employees, closeEvents] = await Promise.all([
    db.select().from(payrollSalaryStructures).orderBy(desc(payrollSalaryStructures.createdAt)),
    db.select({ assignment: payrollSalaryAssignments, employee: employeeProfiles, structure: payrollSalaryStructures }).from(payrollSalaryAssignments).innerJoin(employeeProfiles, eq(payrollSalaryAssignments.employeeProfileId, employeeProfiles.id)).innerJoin(payrollSalaryStructures, eq(payrollSalaryAssignments.salaryStructureId, payrollSalaryStructures.id)).where(eq(payrollSalaryAssignments.status, "active")).orderBy(desc(payrollSalaryAssignments.effectiveDate)),
    db.select().from(payrollRuns).orderBy(desc(payrollRuns.postingDate)),
    db.select().from(payrollRunApprovals).orderBy(desc(payrollRunApprovals.requestedAt)),
    db.select({ slip: payrollSalarySlips, employee: employeeProfiles, run: payrollRuns }).from(payrollSalarySlips).innerJoin(employeeProfiles, eq(payrollSalarySlips.employeeProfileId, employeeProfiles.id)).innerJoin(payrollRuns, eq(payrollSalarySlips.payrollRunId, payrollRuns.id)).orderBy(desc(payrollSalarySlips.issuedAt)),
    db.select().from(payrollTaxSlabs).orderBy(payrollTaxSlabs.fiscalYear),
    db.select({ declaration: payrollTaxDeclarations, employee: employeeProfiles }).from(payrollTaxDeclarations).innerJoin(employeeProfiles, eq(payrollTaxDeclarations.employeeProfileId, employeeProfiles.id)).orderBy(desc(payrollTaxDeclarations.createdAt)),
    db.select().from(employeeProfiles).orderBy(employeeProfiles.name),
    db.select().from(payrollCloseAuditEvents).orderBy(desc(payrollCloseAuditEvents.occurredAt)),
  ]);
  const approvalsByRun = new Map<number, PayrollApproval[]>();
  approvals.forEach(approval => approvalsByRun.set(approval.payrollRunId, [...(approvalsByRun.get(approval.payrollRunId) ?? []), approval]));
  const runsById = new Map(runs.map(run => [run.id, run.runCode]));
  return {
    structures: structures.map(clientStructure),
    assignments: assignments.map(row => ({ id: row.assignment.assignmentCode, employeeId: row.employee.employeeCode, employeeName: row.employee.name, department: row.employee.department, structureId: row.structure.structureCode, structureName: row.structure.name, basePay: row.structure.basePay, currency: row.assignment.currency, effectiveDate: displayDate(row.assignment.effectiveDate) })),
    entries: runs.map(run => clientRun(run, approvalsByRun.get(run.id))),
    salarySlips: slips.map(row => ({ id: row.slip.slipCode, employeeId: row.employee.employeeCode, employeeName: row.employee.name, department: row.employee.department, payPeriod: row.run.payPeriod, basePay: row.slip.basePay, allowances: row.slip.allowances, deductions: row.slip.deductions, netPay: row.slip.netPay, attendanceDays: row.slip.attendanceDays })),
    taxSlabs: slabs.map(row => ({ id: row.slabCode, fiscalYear: row.fiscalYear, range: row.incomeRange, rate: row.rate, exemptionLimit: row.exemptionLimit })),
    declarations: declarations.map(row => ({ id: row.declaration.declarationCode, employeeId: row.employee.employeeCode, employeeName: row.employee.name, fiscalYear: row.declaration.fiscalYear, category: row.declaration.category, amount: row.declaration.amount, status: declarationStatus[row.declaration.status] })),
    employees: employees.map(profile => ({ id: profile.employeeCode, name: profile.name, department: profile.department })),
    closeAudit: closeEvents.map(event => ({ id: event.eventCode, runCode: runsById.get(event.payrollRunId) ?? "", eventType: event.eventType, tierLevel: event.tierLevel, title: event.title, detail: event.detail, actorName: event.actorName, actorRole: event.actorRole, occurredAt: event.occurredAt.toISOString() })),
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

export async function createPayrollRun(input: RunInput, requestedBy?: PayrollActor) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  if (!hasPayrollRole(requestedBy, "payroll_ops")) throw new Error("Only Payroll Ops can open a payroll run");
  const runCode = `PR-${nanoid(7).toUpperCase()}`;
  await db.insert(payrollRuns).values({ runCode, ...input, postingDate: dateInput(input.postingDate), status: "draft", createdBy: actorName(requestedBy) });
  const row = await getRun(runCode);
  await addCloseAudit(db, { payrollRunId: row.id, eventType: "run_created", title: "Payroll run opened", detail: `${row.payPeriod} payroll run was opened for ${row.department}.`, actor: requestedBy });
  return clientRun(row);
}

export async function requestPayrollRunApproval(runCode: string, requestedBy?: PayrollActor) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  if (!hasPayrollRole(requestedBy, "payroll_ops")) throw new Error("Only Payroll Ops can submit a payroll run for review");
  const run = await getRun(runCode);
  if (run.status === "posted") throw new Error("Posted payroll runs cannot be resubmitted for approval");
  const existing = await db.select().from(payrollRunApprovals).where(eq(payrollRunApprovals.payrollRunId, run.id));
  if (!existing.some(approval => approval.tierLevel === 1)) {
    await db.insert(payrollRunApprovals).values({ approvalCode: `PA-${nanoid(7).toUpperCase()}`, payrollRunId: run.id, tierLevel: 1, requiredRole: "people_finance", status: "pending", requestedBy: actorName(requestedBy) });
    await addCloseAudit(db, { payrollRunId: run.id, eventType: "approval_requested", tierLevel: 1, title: "Tier 1 review requested", detail: "People Finance review is now required before the Finance Controller can close this run.", actor: requestedBy });
  }
  await db.update(payrollRuns).set({ status: "ready" }).where(eq(payrollRuns.id, run.id));
  return { runCode, approvalStatus: "Pending" as const, nextApprovalRole: "people_finance" as const };
}

export async function decidePayrollRunApproval(runCode: string, decision: "Approved" | "Rejected", decidedBy?: PayrollActor) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  const run = await getRun(runCode);
  const rows = await db.select().from(payrollRunApprovals).where(eq(payrollRunApprovals.payrollRunId, run.id));
  const approval = rows.filter(item => item.status === "pending").sort((a, b) => a.tierLevel - b.tierLevel)[0];
  if (!approval) throw new Error("Payroll approval was not requested");
  if (!hasPayrollRole(decidedBy, approval.requiredRole)) throw new Error(`This approval tier requires the ${approval.requiredRole.replace("_", " ")} role`);
  const target = decision === "Approved" ? "approved" : "rejected";
  await db.update(payrollRunApprovals).set({ status: target, decidedBy: actorName(decidedBy), decidedAt: new Date() }).where(eq(payrollRunApprovals.id, approval.id));
  await addCloseAudit(db, { payrollRunId: run.id, eventType: decision === "Approved" ? "approval_approved" : "approval_rejected", tierLevel: approval.tierLevel, title: `Tier ${approval.tierLevel} ${decision.toLowerCase()}`, detail: `${approval.requiredRole.replace("_", " ")} ${decision.toLowerCase()} this payroll run.`, actor: decidedBy });
  if (decision === "Rejected") {
    await db.update(payrollRuns).set({ status: "draft" }).where(eq(payrollRuns.id, run.id));
    return { runCode, status: decision, nextApprovalRole: null };
  }
  const next = approvalTiers.find(tier => tier.level === approval.tierLevel + 1);
  if (next) {
    await db.insert(payrollRunApprovals).values({ approvalCode: `PA-${nanoid(7).toUpperCase()}`, payrollRunId: run.id, tierLevel: next.level, requiredRole: next.role, status: "pending", requestedBy: actorName(decidedBy) });
    await addCloseAudit(db, { payrollRunId: run.id, eventType: "approval_requested", tierLevel: next.level, title: `Tier ${next.level} review requested`, detail: `${next.label} is now required before posting.`, actor: decidedBy });
  }
  await db.update(payrollRuns).set({ status: "ready" }).where(eq(payrollRuns.id, run.id));
  return { runCode, status: decision, nextApprovalRole: next?.role ?? null };
}

export async function postPayrollRun(runCode: string, postedBy?: PayrollActor) {
  await ensurePayrollManagementSeeded();
  const db = await requireDatabase();
  if (!hasPayrollRole(postedBy, "finance_controller")) throw new Error("Only the Finance Controller can post a payroll run");
  const run = await getRun(runCode);
  if (run.status === "posted") return clientRun(run);
  const approvals = await db.select().from(payrollRunApprovals).where(eq(payrollRunApprovals.payrollRunId, run.id));
  if (run.status !== "ready" || approvalTiers.some(tier => !approvals.some(approval => approval.tierLevel === tier.level && approval.status === "approved"))) throw new Error("Both People Finance and Finance Controller approvals are required before posting");
  await db.update(payrollRuns).set({ status: "posted", createdBy: actorName(postedBy) }).where(eq(payrollRuns.id, run.id));
  await addCloseAudit(db, { payrollRunId: run.id, eventType: "run_posted", title: "Payroll run posted", detail: "All approval tiers completed and the payroll close was posted.", actor: postedBy });
  const existingSlips = await db.select({ id: payrollSalarySlips.id }).from(payrollSalarySlips).where(eq(payrollSalarySlips.payrollRunId, run.id)).limit(1);
  if (!existingSlips.length) {
    const rows = await db.select({ assignment: payrollSalaryAssignments, structure: payrollSalaryStructures }).from(payrollSalaryAssignments).innerJoin(payrollSalaryStructures, eq(payrollSalaryAssignments.salaryStructureId, payrollSalaryStructures.id)).where(eq(payrollSalaryAssignments.status, "active"));
    if (rows.length) await db.insert(payrollSalarySlips).values(rows.map(row => {
      const allowances = row.structure.housingAllowance + row.structure.transportAllowance;
      const deductions = Math.round((row.structure.basePay + allowances) * 0.18);
      return { slipCode: `SL-${run.runCode}-${row.assignment.employeeProfileId}`, payrollRunId: run.id, employeeProfileId: row.assignment.employeeProfileId, basePay: row.structure.basePay, allowances, deductions, netPay: row.structure.basePay + allowances - deductions, attendanceDays: 22 };
    }));
    if (rows.length) await addCloseAudit(db, { payrollRunId: run.id, eventType: "salary_slips_issued", title: "Salary slips issued", detail: `${rows.length} salary slips were generated for active assignments.`, actor: postedBy });
  }
  const updated = await getRun(runCode);
  return clientRun(updated, approvals);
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
