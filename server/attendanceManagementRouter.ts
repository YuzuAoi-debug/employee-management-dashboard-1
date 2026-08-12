import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  createAttendanceLeaveRequest,
  decideAttendanceLeaveRequest,
  createAttendanceShiftProtocol,
  listAttendanceCalendarSummary,
  listAttendanceDailyLogs,
  listAttendanceLeaveRequests,
  listAttendanceShiftProtocols,
  listAttendanceShiftWorkspace,
  removeAttendanceShiftAssignment,
  reviewAttendanceShiftProtocol,
  saveAttendanceDailyLog,
  saveAttendanceShiftAssignment,
  updateAttendanceShiftProtocol,
} from "./attendanceManagement";
import { adminProcedure, protectedProcedure, router } from "./_core/trpc";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use ISO date format YYYY-MM-DD");

function serviceError(error: unknown): never {
  if (error instanceof TRPCError) throw error;
  const message = error instanceof Error ? error.message : "Attendance Log/Management request failed";
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message });
}

export const attendanceManagementRouter = router({
  listDailyLogs: protectedProcedure.input(z.object({ date: dateSchema })).query(async ({ input }) => {
    try { return await listAttendanceDailyLogs(input.date); } catch (error) { serviceError(error); }
  }),
  listCalendarSummary: protectedProcedure.input(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/, "Use ISO month format YYYY-MM") })).query(async ({ input }) => {
    try { return await listAttendanceCalendarSummary(input.month); } catch (error) { serviceError(error); }
  }),
  listLeaveRequests: protectedProcedure.query(async () => {
    try { return await listAttendanceLeaveRequests(); } catch (error) { serviceError(error); }
  }),
  listShiftWorkspace: protectedProcedure.query(async () => {
    try { return await listAttendanceShiftWorkspace(); } catch (error) { serviceError(error); }
  }),
  listProtocols: protectedProcedure.query(async () => {
    try { return await listAttendanceShiftProtocols(); } catch (error) { serviceError(error); }
  }),
  saveDailyLog: adminProcedure.input(z.object({
    employeeId: z.string().trim().min(1).max(48),
    date: dateSchema,
    status: z.enum(["Present", "Remote", "Late", "On leave", "Absent"]),
    workMode: z.enum(["On-site", "Hybrid", "Remote"]),
    checkIn: z.string().trim().max(12).optional(),
    checkOut: z.string().trim().max(12).optional(),
    duration: z.string().trim().max(24).optional(),
    note: z.string().trim().max(2000).optional(),
  })).mutation(async ({ input }) => {
    try { return await saveAttendanceDailyLog(input); } catch (error) { serviceError(error); }
  }),
  decideLeave: adminProcedure.input(z.object({ requestId: z.string().trim().min(1).max(48), status: z.enum(["Approved", "Rejected"]) })).mutation(async ({ input, ctx }) => {
    try { return await decideAttendanceLeaveRequest(input.requestId, input.status, ctx.user.name); } catch (error) { serviceError(error); }
  }),
  createLeave: adminProcedure.input(z.object({
    employeeId: z.string().trim().min(1).max(48),
    type: z.string().trim().min(3).max(120),
    startDate: dateSchema,
    endDate: dateSchema,
    remaining: z.number().int().min(0).max(365),
    reason: z.string().trim().max(2000).optional(),
  })).mutation(async ({ input }) => {
    try { return await createAttendanceLeaveRequest(input); } catch (error) { serviceError(error); }
  }),
  saveShiftAssignment: adminProcedure.input(z.object({
    employeeId: z.string().trim().min(1).max(48),
    date: dateSchema,
    shiftId: z.string().trim().min(1).max(48),
    state: z.enum(["Scheduled", "On leave", "Open"]),
    note: z.string().trim().max(2000).optional(),
  })).mutation(async ({ input }) => {
    try { return await saveAttendanceShiftAssignment(input); } catch (error) { serviceError(error); }
  }),
  removeShiftAssignment: adminProcedure.input(z.object({ employeeId: z.string().trim().min(1).max(48), date: dateSchema })).mutation(async ({ input }) => {
    try { return await removeAttendanceShiftAssignment(input.employeeId, input.date); } catch (error) { serviceError(error); }
  }),
  updateProtocolStatus: adminProcedure.input(z.object({ protocolId: z.string().trim().min(1).max(48), status: z.enum(["Active", "Draft"]) })).mutation(async ({ input }) => {
    try { return await updateAttendanceShiftProtocol(input.protocolId, input.status); } catch (error) { serviceError(error); }
  }),
  createProtocol: adminProcedure.input(z.object({
    name: z.string().trim().min(3).max(180),
    audience: z.string().trim().min(3).max(160),
    cadence: z.string().trim().min(3).max(120),
    owner: z.string().trim().min(2).max(160),
    gracePeriod: z.string().trim().min(2).max(80),
    escalation: z.string().trim().min(3).max(240),
    description: z.string().trim().min(8).max(5000),
    checklist: z.array(z.string().trim().min(2).max(500)).min(1).max(12),
  })).mutation(async ({ input }) => {
    try { return await createAttendanceShiftProtocol(input); } catch (error) { serviceError(error); }
  }),
  reviewProtocol: adminProcedure.input(z.object({ protocolId: z.string().trim().min(1).max(48) })).mutation(async ({ input, ctx }) => {
    try { return await reviewAttendanceShiftProtocol(input.protocolId, ctx.user.name); } catch (error) { serviceError(error); }
  }),
});
