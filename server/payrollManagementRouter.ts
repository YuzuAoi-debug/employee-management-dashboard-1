import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  assignPayrollSalaryStructure,
  createPayrollRun,
  createPayrollSalaryStructure,
  decidePayrollRunApproval,
  listPayrollWorkspace,
  postPayrollRun,
  resolvePayrollActor,
  requestPayrollRunApproval,
  verifyPayrollTaxDeclaration,
} from "./payrollManagement";
import { adminProcedure, protectedProcedure, router } from "./_core/trpc";

function serviceError(error: unknown): never {
  if (error instanceof TRPCError) throw error;
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: error instanceof Error ? error.message : "Payroll Management request failed" });
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use ISO date format YYYY-MM-DD");
const codeSchema = z.string().trim().min(1).max(48);

export const payrollManagementRouter = router({
  listWorkspace: protectedProcedure.query(async () => { try { return await listPayrollWorkspace(); } catch (error) { serviceError(error); } }),
  createStructure: adminProcedure.input(z.object({ name: z.string().trim().min(3).max(180), grade: z.string().trim().min(2).max(80), basePay: z.number().int().min(0).max(10_000_000), housingAllowance: z.number().int().min(0).max(10_000_000), transportAllowance: z.number().int().min(0).max(10_000_000) })).mutation(async ({ input }) => { try { return await createPayrollSalaryStructure(input); } catch (error) { serviceError(error); } }),
  assignStructure: adminProcedure.input(z.object({ employeeId: codeSchema, structureId: codeSchema, effectiveDate: dateSchema })).mutation(async ({ input }) => { try { return await assignPayrollSalaryStructure(input); } catch (error) { serviceError(error); } }),
  createRun: protectedProcedure.input(z.object({ payPeriod: z.string().trim().min(3).max(80), department: z.string().trim().min(2).max(160), postingDate: dateSchema, attendanceRate: z.number().int().min(0).max(100), employeeCount: z.number().int().min(0).max(100_000), totalEarnings: z.number().int().min(0).max(1_000_000_000), totalDeductions: z.number().int().min(0).max(1_000_000_000) })).mutation(async ({ input, ctx }) => { try { return await createPayrollRun(input, await resolvePayrollActor(ctx.user)); } catch (error) { serviceError(error); } }),
  requestApproval: protectedProcedure.input(z.object({ runCode: codeSchema })).mutation(async ({ input, ctx }) => { try { return await requestPayrollRunApproval(input.runCode, await resolvePayrollActor(ctx.user)); } catch (error) { serviceError(error); } }),
  decideApproval: protectedProcedure.input(z.object({ runCode: codeSchema, decision: z.enum(["Approved", "Rejected"]) })).mutation(async ({ input, ctx }) => { try { return await decidePayrollRunApproval(input.runCode, input.decision, await resolvePayrollActor(ctx.user)); } catch (error) { serviceError(error); } }),
  postRun: protectedProcedure.input(z.object({ runCode: codeSchema })).mutation(async ({ input, ctx }) => { try { return await postPayrollRun(input.runCode, await resolvePayrollActor(ctx.user)); } catch (error) { serviceError(error); } }),
  verifyDeclaration: adminProcedure.input(z.object({ declarationCode: codeSchema })).mutation(async ({ input, ctx }) => { try { return await verifyPayrollTaxDeclaration(input.declarationCode, ctx.user.name); } catch (error) { serviceError(error); } }),
});
