import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { attendanceDailyRecords, attendanceLeaveRequests, attendanceProtocolReviews, attendanceShiftAssignments, attendanceShiftProtocols, employeeProfiles } from "../drizzle/schema";
import { getDb } from "./db";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

const verificationUser: AuthenticatedUser = {
  id: -2,
  openId: "attendance-management-verification-admin",
  email: "attendance.verification@example.com",
  name: "Attendance Verification",
  loginMethod: "test",
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const context: TrpcContext = { user: verificationUser, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
let verificationEmployeeId: string | undefined;
let verificationLeaveCode: string | undefined;
let verificationProtocolCode: string | undefined;

afterAll(async () => {
  if (!verificationEmployeeId) return;
  const db = await getDb();
  if (!db) return;
  const [profile] = await db.select().from(employeeProfiles).where(eq(employeeProfiles.employeeCode, verificationEmployeeId)).limit(1);
  if (!profile) return;
  await db.delete(attendanceDailyRecords).where(eq(attendanceDailyRecords.recordCode, `ATT-20260707-${verificationEmployeeId}`));
  await db.delete(attendanceShiftAssignments).where(and(eq(attendanceShiftAssignments.employeeProfileId, profile.id), eq(attendanceShiftAssignments.shiftDate, "2026-07-07")));
  if (verificationLeaveCode) await db.delete(attendanceLeaveRequests).where(eq(attendanceLeaveRequests.requestCode, verificationLeaveCode));
  await db.delete(attendanceProtocolReviews).where(eq(attendanceProtocolReviews.reviewedBy, verificationUser.name));
  if (verificationProtocolCode) {
    const [protocol] = await db.select().from(attendanceShiftProtocols).where(eq(attendanceShiftProtocols.protocolCode, verificationProtocolCode)).limit(1);
    if (protocol) await db.delete(attendanceProtocolReviews).where(eq(attendanceProtocolReviews.protocolId, protocol.id));
    await db.delete(attendanceShiftProtocols).where(eq(attendanceShiftProtocols.protocolCode, verificationProtocolCode));
  }
});

describe("Attendance Log/Management authenticated persistence", () => {
  it("persists daily logs, leave review decisions, shift assignment changes, and protocol actions through the protected router", async () => {
    const caller = appRouter.createCaller(context);
    const dailyLogs = await caller.attendanceManagement.listDailyLogs({ date: "2026-06-18" });
    expect(dailyLogs.length).toBeGreaterThanOrEqual(6);
    verificationEmployeeId = dailyLogs[0]!.employeeId;

    const calendarSummary = await caller.attendanceManagement.listCalendarSummary({ month: "2026-06" });
    expect(calendarSummary.some(day => day.date === "2026-06-18" && day.logged > 0)).toBe(true);

    const savedLogs = await caller.attendanceManagement.saveDailyLog({ employeeId: verificationEmployeeId, date: "2026-07-07", status: "Remote", workMode: "Remote", checkIn: "08:51", checkOut: "17:58", duration: "09h 07m", note: "Controlled persistence verification." });
    expect(savedLogs.find(log => log.employeeId === verificationEmployeeId)).toMatchObject({ status: "Remote", workMode: "Remote", note: "Controlled persistence verification." });

    const db = await getDb();
    expect(db).toBeDefined();
    const createdLeave = await caller.attendanceManagement.createLeave({
      employeeId: verificationEmployeeId,
      type: "Verification leave",
      startDate: "2026-07-08",
      endDate: "2026-07-08",
      remaining: 5,
      reason: "Controlled persistence verification.",
    });
    verificationLeaveCode = createdLeave.id;
    const leaveRequests = await caller.attendanceManagement.listLeaveRequests();
    const pending = leaveRequests.find(request => request.id === createdLeave.id);
    expect(pending).toMatchObject({ employeeId: verificationEmployeeId, type: "Verification leave", status: "Pending" });
    const approvedLeaves = await caller.attendanceManagement.decideLeave({ requestId: pending!.id, status: "Approved" });
    expect(approvedLeaves.find(request => request.id === pending!.id)?.status).toBe("Approved");
    const retryLeaves = await caller.attendanceManagement.decideLeave({ requestId: pending!.id, status: "Approved" });
    expect(retryLeaves.find(request => request.id === pending!.id)?.status).toBe("Approved");

    const shiftWorkspace = await caller.attendanceManagement.listShiftWorkspace();
    expect(shiftWorkspace.employees.some(person => person.id === verificationEmployeeId)).toBe(true);
    const template = shiftWorkspace.templates[0]!;
    const savedShifts = await caller.attendanceManagement.saveShiftAssignment({ employeeId: verificationEmployeeId, date: "2026-07-07", shiftId: template.id, state: "Scheduled", note: "Controlled verification shift." });
    expect(savedShifts.assignments.find(assignment => assignment.employeeId === verificationEmployeeId && assignment.date === "2026-07-07")).toMatchObject({ shiftId: template.id, state: "Scheduled" });
    const removedShifts = await caller.attendanceManagement.removeShiftAssignment({ employeeId: verificationEmployeeId, date: "2026-07-07" });
    expect(removedShifts.assignments.some(assignment => assignment.employeeId === verificationEmployeeId && assignment.date === "2026-07-07")).toBe(false);

    const protocols = await caller.attendanceManagement.listProtocols();
    const protocol = protocols[0]!;
    const updatedProtocols = await caller.attendanceManagement.updateProtocolStatus({ protocolId: protocol.id, status: "Draft" });
    expect(updatedProtocols.find(item => item.id === protocol.id)?.status).toBe("Draft");
    const review = await caller.attendanceManagement.reviewProtocol({ protocolId: protocol.id });
    expect(review.protocolId).toBe(protocol.id);
    expect(review.reviewCount).toBeGreaterThan(0);

    const createdProtocol = await caller.attendanceManagement.createProtocol({
      name: "Verification weekend handover",
      audience: "Support leads",
      cadence: "Every weekend opening",
      owner: "Attendance Verification",
      gracePeriod: "15 minutes",
      escalation: "Escalate coverage gaps to the duty manager.",
      description: "Controlled protocol authoring verification for the persisted Shift Protocols workflow.",
      checklist: ["Confirm weekend coverage", "Assign the handover owner"],
    });
    verificationProtocolCode = createdProtocol.id;
    expect(createdProtocol).toMatchObject({ name: "Verification weekend handover", status: "Draft", reviewCount: 0, lastReviewedAt: null });

    const createdReview = await caller.attendanceManagement.reviewProtocol({ protocolId: createdProtocol.id });
    expect(createdReview).toMatchObject({ protocolId: createdProtocol.id, reviewCount: 1 });
    const persistedProtocol = (await caller.attendanceManagement.listProtocols()).find(item => item.id === createdProtocol.id);
    expect(persistedProtocol?.reviewCount).toBe(1);
    expect(persistedProtocol?.lastReviewedAt).toBeInstanceOf(Date);
  }, 75_000);
});
