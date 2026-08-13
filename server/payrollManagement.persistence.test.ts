import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { payrollRunApprovals, payrollRuns, payrollSalarySlips, payrollSalaryStructures, payrollTaxDeclarations } from "../drizzle/schema";
import { getDb } from "./db";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

const verificationUser: AuthenticatedUser = {
  id: -3,
  openId: "payroll-management-verification-admin",
  email: "payroll.verification@example.com",
  name: "Payroll Verification",
  loginMethod: "test",
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const context: TrpcContext = { user: verificationUser, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
let verificationRunCode: string | undefined;
let verificationStructureCode: string | undefined;
let declarationRollback: { declarationCode: string; status: "submitted" | "verified" | "needs_evidence"; reviewedBy: string | null; reviewedAt: Date | null } | undefined;

afterAll(async () => {
  const db = await getDb();
  if (!db) return;
  if (verificationRunCode) {
    const [run] = await db.select().from(payrollRuns).where(eq(payrollRuns.runCode, verificationRunCode)).limit(1);
    if (run) {
      await db.delete(payrollSalarySlips).where(eq(payrollSalarySlips.payrollRunId, run.id));
      await db.delete(payrollRunApprovals).where(eq(payrollRunApprovals.payrollRunId, run.id));
      await db.delete(payrollRuns).where(eq(payrollRuns.id, run.id));
    }
  }
  if (verificationStructureCode) await db.delete(payrollSalaryStructures).where(eq(payrollSalaryStructures.structureCode, verificationStructureCode));
  if (declarationRollback) await db.update(payrollTaxDeclarations).set({ status: declarationRollback.status, reviewedBy: declarationRollback.reviewedBy, reviewedAt: declarationRollback.reviewedAt }).where(eq(payrollTaxDeclarations.declarationCode, declarationRollback.declarationCode));
});

describe("Payroll Management authenticated persistence", () => {
  it("persists payroll records, approvals, salary slips, structures, and declaration verification through the protected router", async () => {
    const caller = appRouter.createCaller(context);
    const startingWorkspace = await caller.payrollManagement.listWorkspace();
    expect(startingWorkspace.entries.length).toBeGreaterThan(0);
    expect(startingWorkspace.salarySlips.length).toBeGreaterThan(0);

    const createdStructure = await caller.payrollManagement.createStructure({
      name: "Verification payroll band",
      grade: "V1 · Test",
      basePay: 4100,
      housingAllowance: 550,
      transportAllowance: 180,
    });
    verificationStructureCode = createdStructure.id;
    expect(createdStructure).toMatchObject({ name: "Verification payroll band", status: "Draft", employerCost: 5289 });

    const createdRun = await caller.payrollManagement.createRun({
      payPeriod: "Verification 2026",
      department: "Controlled testing",
      postingDate: "2026-12-18",
      attendanceRate: 100,
      employeeCount: 1,
      totalEarnings: 4100,
      totalDeductions: 740,
    });
    verificationRunCode = createdRun.id;
    expect(createdRun).toMatchObject({ payPeriod: "Verification 2026", status: "Draft" });

    const approvalRequested = await caller.payrollManagement.requestApproval({ runCode: createdRun.id });
    expect(approvalRequested).toMatchObject({ runCode: createdRun.id, approvalStatus: "Pending" });
    const approval = await caller.payrollManagement.decideApproval({ runCode: createdRun.id, decision: "Approved" });
    expect(approval).toMatchObject({ runCode: createdRun.id, status: "Approved" });
    const postedRun = await caller.payrollManagement.postRun({ runCode: createdRun.id });
    expect(postedRun).toMatchObject({ id: createdRun.id, status: "Posted" });

    const postedWorkspace = await caller.payrollManagement.listWorkspace();
    expect(postedWorkspace.entries.find((entry) => entry.id === createdRun.id)?.status).toBe("Posted");
    expect(postedWorkspace.salarySlips.some((slip) => slip.payPeriod === "Verification 2026")).toBe(true);

    const declaration = postedWorkspace.declarations.find((item) => item.status !== "Verified");
    expect(declaration).toBeDefined();
    const db = await getDb();
    const [sourceDeclaration] = await db!.select().from(payrollTaxDeclarations).where(eq(payrollTaxDeclarations.declarationCode, declaration!.id)).limit(1);
    declarationRollback = { declarationCode: sourceDeclaration!.declarationCode, status: sourceDeclaration!.status, reviewedBy: sourceDeclaration!.reviewedBy, reviewedAt: sourceDeclaration!.reviewedAt };
    const verified = await caller.payrollManagement.verifyDeclaration({ declarationCode: declaration!.id });
    expect(verified).toMatchObject({ declarationCode: declaration!.id, status: "Verified" });
  }, 75_000);
});
