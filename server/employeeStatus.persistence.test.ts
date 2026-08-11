import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { employeeProfiles } from "../drizzle/schema";
import { getDb } from "./db";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

const verificationUser: AuthenticatedUser = {
  id: -1,
  openId: "employee-status-verification-admin",
  email: "verification.admin@example.com",
  name: "Verification Admin",
  loginMethod: "test",
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const context: TrpcContext = {
  user: verificationUser,
  req: { protocol: "https", headers: {} } as TrpcContext["req"],
  res: {} as TrpcContext["res"],
};

let verificationEmployeeCode: string | undefined;

afterAll(async () => {
  if (!verificationEmployeeCode) return;
  const db = await getDb();
  if (!db) return;
  await db.delete(employeeProfiles).where(eq(employeeProfiles.employeeCode, verificationEmployeeCode));
});

describe("employeeStatus authenticated persistence", () => {
  it("persists an admin-created profile, approved transfer, and audit history through the protected router", async () => {
    const caller = appRouter.createCaller(context);
    const seededEmployees = await caller.employeeStatus.listEmployees();
    expect(seededEmployees.length).toBeGreaterThanOrEqual(6);

    const created = await caller.employeeStatus.createEmployee({
      name: "Persistence Verification",
      role: "People Operations Analyst",
      department: "Operations",
      location: "Singapore",
      status: "Active",
      payGrade: "P2 · IC",
      phone: "+65 8000 0101",
      personalEmail: "persistence.verification@gmail.com",
      homeAddress: "101 Verification Lane, Singapore 018956",
      taxpayerIdMasked: "•••• •••• 0101",
    });
    verificationEmployeeCode = created.id;
    expect(created).toMatchObject({ name: "Persistence Verification", department: "Operations", status: "Active" });

    const updated = await caller.employeeStatus.updateEmployee({
      employeeId: created.id,
      draft: {
        name: "Persistence Verification",
        role: "People Operations Analyst",
        department: "Operations",
        location: "Singapore",
        status: "Active",
        payGrade: "P3 · IC",
        phone: "+65 8000 0101",
        personalEmail: "persistence.verification@gmail.com",
        homeAddress: "101 Verification Lane, Singapore 018956",
        taxpayerIdMasked: "•••• •••• 0101",
      },
    });
    expect(updated.payGrade).toBe("P3 · IC");

    const workflow = await caller.employeeStatus.createRequest({
      type: "transfer",
      employeeId: created.id,
      department: "People",
      location: "Lagos",
      workMode: "Hybrid",
      effectiveDate: "2026-12-01",
      reason: "Verification of a persisted cross-functional employee transfer.",
    });
    expect(workflow.request).toMatchObject({ employeeId: created.id, status: "Pending", type: "transfer" });

    const decided = await caller.employeeStatus.decideRequest({ requestId: workflow.request.id, status: "Approved" });
    expect(decided.request.status).toBe("Approved");
    expect(decided.employee).toMatchObject({ department: "People", location: "Lagos", workMode: "Hybrid" });
    expect(decided.employee.auditTrail.some(event => event.requestId === workflow.request.id && event.status === "Approved")).toBe(true);

    const retriedDecision = await caller.employeeStatus.decideRequest({ requestId: workflow.request.id, status: "Approved" });
    expect(retriedDecision.request).toMatchObject({ id: workflow.request.id, status: "Approved" });
    expect(retriedDecision.employee.auditTrail.filter(event => event.requestId === workflow.request.id)).toHaveLength(1);

    const persistedRequests = await caller.employeeStatus.listRequests();
    expect(persistedRequests.find(request => request.id === workflow.request.id)).toMatchObject({ status: "Approved", employeeId: created.id });
  }, 30_000);
});
