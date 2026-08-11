import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  createEmployeeStatusProfile,
  createEmployeeWorkflowRequest,
  decideEmployeeWorkflowRequest,
  listEmployeeStatusProfiles,
  listEmployeeStatusRequests,
  updateEmployeeStatusProfile,
} from "./employeeStatus";
import { adminProcedure, protectedProcedure, router } from "./_core/trpc";

const employeeDraftSchema = z.object({
  name: z.string().trim().min(2).max(160),
  role: z.string().trim().min(2).max(160),
  department: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  status: z.enum(["Active", "On leave", "Probation", "Remote"]),
  payGrade: z.string().trim().min(1).max(64),
  phone: z.string().trim().min(1).max(64),
  personalEmail: z.string().trim().email().max(320),
  homeAddress: z.string().trim().min(3).max(2000),
  taxpayerIdMasked: z.string().trim().min(4).max(64),
});

const workflowDraftSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("transfer"), employeeId: z.string().trim().min(1), department: z.string().trim().min(2).max(120), location: z.string().trim().min(2).max(120), workMode: z.enum(["On-site", "Hybrid", "Remote"]), effectiveDate: z.string().date(), reason: z.string().trim().min(4).max(2000) }),
  z.object({ type: z.literal("promotion"), employeeId: z.string().trim().min(1), role: z.string().trim().min(2).max(160), payGrade: z.string().trim().min(1).max(64), effectiveDate: z.string().date(), rationale: z.string().trim().min(4).max(2000) }),
]);

function serviceError(error: unknown): never {
  if (error instanceof TRPCError) throw error;
  const message = error instanceof Error ? error.message : "Employee Status Management request failed";
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message });
}

export const employeeStatusRouter = router({
  listEmployees: protectedProcedure.query(async () => {
    try { return await listEmployeeStatusProfiles(); } catch (error) { serviceError(error); }
  }),
  listRequests: protectedProcedure.query(async () => {
    try { return await listEmployeeStatusRequests(); } catch (error) { serviceError(error); }
  }),
  createEmployee: adminProcedure.input(employeeDraftSchema).mutation(async ({ input, ctx }) => {
    try { return await createEmployeeStatusProfile(input, ctx.user.name); } catch (error) { serviceError(error); }
  }),
  updateEmployee: adminProcedure.input(z.object({ employeeId: z.string().trim().min(1), draft: employeeDraftSchema })).mutation(async ({ input }) => {
    try { return await updateEmployeeStatusProfile(input.employeeId, input.draft); } catch (error) { serviceError(error); }
  }),
  createRequest: adminProcedure.input(workflowDraftSchema).mutation(async ({ input, ctx }) => {
    try { return await createEmployeeWorkflowRequest(input, ctx.user.name); } catch (error) { serviceError(error); }
  }),
  decideRequest: adminProcedure.input(z.object({ requestId: z.string().trim().min(1), status: z.enum(["Approved", "Rejected"]) })).mutation(async ({ input, ctx }) => {
    try { return await decideEmployeeWorkflowRequest(input.requestId, input.status, ctx.user.name); } catch (error) { serviceError(error); }
  }),
});
