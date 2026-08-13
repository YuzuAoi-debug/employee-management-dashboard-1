import { foreignKey, index, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "payroll_ops", "people_finance", "finance_controller"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const employeeProfiles = mysqlTable(
  "employeeProfiles",
  {
    id: int("id").autoincrement().primaryKey(),
    employeeCode: varchar("employeeCode", { length: 32 }).notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    initials: varchar("initials", { length: 8 }).notNull(),
    role: varchar("role", { length: 160 }).notNull(),
    department: varchar("department", { length: 120 }).notNull(),
    location: varchar("location", { length: 120 }).notNull(),
    status: mysqlEnum("status", ["active", "on_leave", "probation", "remote"]).notNull().default("active"),
    joinedAt: timestamp("joinedAt").notNull().defaultNow(),
    workEmail: varchar("workEmail", { length: 320 }).notNull(),
    personalEmail: varchar("personalEmail", { length: 320 }).notNull(),
    phone: varchar("phone", { length: 64 }).notNull(),
    homeAddress: text("homeAddress").notNull(),
    payGrade: varchar("payGrade", { length: 64 }).notNull(),
    employmentType: mysqlEnum("employmentType", ["full_time", "part_time", "contractor"]).notNull().default("full_time"),
    taxpayerIdMasked: varchar("taxpayerIdMasked", { length: 64 }).notNull(),
    emergencyContactName: varchar("emergencyContactName", { length: 160 }).notNull(),
    emergencyContactRelationship: varchar("emergencyContactRelationship", { length: 80 }).notNull(),
    emergencyContactPhone: varchar("emergencyContactPhone", { length: 64 }).notNull(),
    costCenter: varchar("costCenter", { length: 64 }).notNull(),
    probationEnd: varchar("probationEnd", { length: 64 }).notNull(),
    lastReview: varchar("lastReview", { length: 64 }).notNull(),
    manager: varchar("manager", { length: 160 }).notNull(),
    workMode: mysqlEnum("workMode", ["on_site", "hybrid", "remote"]).notNull().default("hybrid"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [
    index("employeeProfiles_department_idx").on(table.department),
    index("employeeProfiles_status_idx").on(table.status),
  ],
);

export const employeeWorkflowRequests = mysqlTable(
  "employeeWorkflowRequests",
  {
    id: int("id").autoincrement().primaryKey(),
    requestCode: varchar("requestCode", { length: 40 }).notNull().unique(),
    employeeProfileId: int("employeeProfileId").notNull(),
    type: mysqlEnum("type", ["transfer", "promotion"]).notNull(),
    status: mysqlEnum("status", ["pending", "approved", "rejected"]).notNull().default("pending"),
    requestedAt: timestamp("requestedAt").notNull().defaultNow(),
    requestedBy: varchar("requestedBy", { length: 160 }).notNull(),
    effectiveDate: timestamp("effectiveDate").notNull(),
    summary: varchar("summary", { length: 320 }).notNull(),
    reason: text("reason"),
    rationale: text("rationale"),
    targetDepartment: varchar("targetDepartment", { length: 120 }),
    targetLocation: varchar("targetLocation", { length: 120 }),
    targetWorkMode: mysqlEnum("targetWorkMode", ["on_site", "hybrid", "remote"]),
    targetRole: varchar("targetRole", { length: 160 }),
    targetPayGrade: varchar("targetPayGrade", { length: 64 }),
    decidedAt: timestamp("decidedAt"),
    decidedBy: varchar("decidedBy", { length: 160 }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [
    index("employeeWorkflowRequests_employee_idx").on(table.employeeProfileId),
    index("employeeWorkflowRequests_status_idx").on(table.status),
    foreignKey({
      columns: [table.employeeProfileId],
      foreignColumns: [employeeProfiles.id],
      name: "workflow_employee_profile_fk",
    }).onDelete("cascade"),
  ],
);

export const employeeAuditEvents = mysqlTable(
  "employeeAuditEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    auditCode: varchar("auditCode", { length: 40 }).notNull().unique(),
    requestCode: varchar("requestCode", { length: 40 }),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", ["transfer", "promotion"]).notNull(),
    status: mysqlEnum("status", ["pending", "approved", "rejected"]).notNull(),
    occurredAt: timestamp("occurredAt").notNull().defaultNow(),
    title: varchar("title", { length: 220 }).notNull(),
    detail: text("detail").notNull(),
    actor: varchar("actor", { length: 160 }).notNull(),
    decidedAt: timestamp("decidedAt"),
    decidedBy: varchar("decidedBy", { length: 160 }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  table => [
    index("employeeAuditEvents_employee_idx").on(table.employeeProfileId),
    index("employeeAuditEvents_request_idx").on(table.requestCode),
  ],
);

export type EmployeeProfile = typeof employeeProfiles.$inferSelect;
export type InsertEmployeeProfile = typeof employeeProfiles.$inferInsert;
export type EmployeeWorkflowRequest = typeof employeeWorkflowRequests.$inferSelect;
export type EmployeeAuditEvent = typeof employeeAuditEvents.$inferSelect;

export const attendanceDailyRecords = mysqlTable(
  "attendanceDailyRecords",
  {
    id: int("id").autoincrement().primaryKey(),
    recordCode: varchar("recordCode", { length: 48 }).notNull().unique(),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    attendanceDate: varchar("attendanceDate", { length: 10 }).notNull(),
    status: mysqlEnum("status", ["present", "remote", "late", "on_leave", "absent"]).notNull(),
    workMode: mysqlEnum("workMode", ["on_site", "hybrid", "remote"]).notNull().default("hybrid"),
    checkIn: varchar("checkIn", { length: 12 }),
    checkOut: varchar("checkOut", { length: 12 }),
    workDuration: varchar("workDuration", { length: 24 }),
    note: text("note"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [
    index("attendanceRecords_employee_idx").on(table.employeeProfileId),
    index("attendanceRecords_date_idx").on(table.attendanceDate),
  ],
);

export const attendanceEvents = mysqlTable(
  "attendanceEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    eventCode: varchar("eventCode", { length: 48 }).notNull().unique(),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    attendanceDate: varchar("attendanceDate", { length: 10 }).notNull(),
    eventType: mysqlEnum("eventType", ["clock_in", "break_start", "break_end", "clock_out"]).notNull(),
    occurredAt: timestamp("occurredAt").notNull(),
    detail: varchar("detail", { length: 240 }).notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  table => [
    index("attendanceEvents_employee_idx").on(table.employeeProfileId),
    index("attendanceEvents_date_idx").on(table.attendanceDate),
  ],
);

export const attendanceLeaveRequests = mysqlTable(
  "attendanceLeaveRequests",
  {
    id: int("id").autoincrement().primaryKey(),
    requestCode: varchar("requestCode", { length: 48 }).notNull().unique(),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    leaveType: varchar("leaveType", { length: 80 }).notNull(),
    startDate: timestamp("startDate").notNull(),
    endDate: timestamp("endDate").notNull(),
    schedule: varchar("schedule", { length: 160 }).notNull(),
    remainingDays: int("remainingDays").notNull(),
    status: mysqlEnum("status", ["pending", "approved", "rejected"]).notNull().default("pending"),
    reason: text("reason"),
    requestedAt: timestamp("requestedAt").notNull().defaultNow(),
    decidedAt: timestamp("decidedAt"),
    decidedBy: varchar("decidedBy", { length: 160 }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [
    index("attendanceLeave_employee_idx").on(table.employeeProfileId),
    index("attendanceLeave_status_idx").on(table.status),
  ],
);

export const attendanceShiftTemplates = mysqlTable(
  "attendanceShiftTemplates",
  {
    id: int("id").autoincrement().primaryKey(),
    templateCode: varchar("templateCode", { length: 48 }).notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    shortCode: varchar("shortCode", { length: 24 }).notNull(),
    timeRange: varchar("timeRange", { length: 48 }).notNull(),
    location: varchar("location", { length: 120 }).notNull(),
    minimumStaff: int("minimumStaff").notNull(),
    tone: mysqlEnum("tone", ["ink", "mint", "butter", "coral"]).notNull().default("ink"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("attendanceShiftTemplates_code_idx").on(table.shortCode)],
);

export const attendanceShiftAssignments = mysqlTable(
  "attendanceShiftAssignments",
  {
    id: int("id").autoincrement().primaryKey(),
    assignmentCode: varchar("assignmentCode", { length: 48 }).notNull().unique(),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    shiftTemplateId: int("shiftTemplateId").notNull().references(() => attendanceShiftTemplates.id, { onDelete: "cascade" }),
    shiftDate: varchar("shiftDate", { length: 10 }).notNull(),
    state: mysqlEnum("state", ["scheduled", "on_leave", "open"]).notNull().default("scheduled"),
    note: text("note"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [
    index("attendanceShiftAssignments_employee_idx").on(table.employeeProfileId),
    index("attendanceShiftAssignments_date_idx").on(table.shiftDate),
  ],
);

export const attendanceShiftProtocols = mysqlTable(
  "attendanceShiftProtocols",
  {
    id: int("id").autoincrement().primaryKey(),
    protocolCode: varchar("protocolCode", { length: 48 }).notNull().unique(),
    name: varchar("name", { length: 180 }).notNull(),
    audience: varchar("audience", { length: 160 }).notNull(),
    cadence: varchar("cadence", { length: 120 }).notNull(),
    owner: varchar("owner", { length: 160 }).notNull(),
    gracePeriod: varchar("gracePeriod", { length: 80 }).notNull(),
    escalation: varchar("escalation", { length: 240 }).notNull(),
    description: text("description").notNull(),
    checklistJson: text("checklistJson").notNull(),
    status: mysqlEnum("status", ["active", "draft"]).notNull().default("active"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("attendanceProtocols_status_idx").on(table.status)],
);

export const attendanceProtocolReviews = mysqlTable(
  "attendanceProtocolReviews",
  {
    id: int("id").autoincrement().primaryKey(),
    reviewCode: varchar("reviewCode", { length: 48 }).notNull().unique(),
    protocolId: int("protocolId").notNull().references(() => attendanceShiftProtocols.id, { onDelete: "cascade" }),
    reviewedBy: varchar("reviewedBy", { length: 160 }).notNull(),
    reviewedAt: timestamp("reviewedAt").notNull().defaultNow(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  table => [index("attendanceProtocolReviews_protocol_idx").on(table.protocolId)],
);

export type AttendanceDailyRecord = typeof attendanceDailyRecords.$inferSelect;
export type AttendanceLeaveRequest = typeof attendanceLeaveRequests.$inferSelect;
export type AttendanceShiftTemplate = typeof attendanceShiftTemplates.$inferSelect;
export type AttendanceShiftAssignment = typeof attendanceShiftAssignments.$inferSelect;
export type AttendanceShiftProtocol = typeof attendanceShiftProtocols.$inferSelect;

export const payrollSalaryStructures = mysqlTable(
  "payrollSalaryStructures",
  {
    id: int("id").autoincrement().primaryKey(),
    structureCode: varchar("structureCode", { length: 48 }).notNull().unique(),
    name: varchar("name", { length: 180 }).notNull(),
    grade: varchar("grade", { length: 80 }).notNull(),
    basePay: int("basePay").notNull(),
    housingAllowance: int("housingAllowance").notNull().default(0),
    transportAllowance: int("transportAllowance").notNull().default(0),
    employerCost: int("employerCost").notNull(),
    status: mysqlEnum("status", ["active", "draft"]).notNull().default("draft"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("payrollStructures_status_idx").on(table.status)],
);

export const payrollSalaryAssignments = mysqlTable(
  "payrollSalaryAssignments",
  {
    id: int("id").autoincrement().primaryKey(),
    assignmentCode: varchar("assignmentCode", { length: 48 }).notNull().unique(),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    salaryStructureId: int("salaryStructureId").notNull().references(() => payrollSalaryStructures.id, { onDelete: "restrict" }),
    effectiveDate: timestamp("effectiveDate").notNull(),
    currency: varchar("currency", { length: 8 }).notNull().default("USD"),
    status: mysqlEnum("status", ["active", "superseded"]).notNull().default("active"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("payrollAssignments_employee_idx").on(table.employeeProfileId), index("payrollAssignments_status_idx").on(table.status)],
);

export const payrollRuns = mysqlTable(
  "payrollRuns",
  {
    id: int("id").autoincrement().primaryKey(),
    runCode: varchar("runCode", { length: 48 }).notNull().unique(),
    payPeriod: varchar("payPeriod", { length: 80 }).notNull(),
    department: varchar("department", { length: 160 }).notNull(),
    postingDate: timestamp("postingDate").notNull(),
    attendanceRate: int("attendanceRate").notNull(),
    employeeCount: int("employeeCount").notNull(),
    totalEarnings: int("totalEarnings").notNull().default(0),
    totalDeductions: int("totalDeductions").notNull().default(0),
    status: mysqlEnum("status", ["draft", "ready", "posted"]).notNull().default("draft"),
    createdBy: varchar("createdBy", { length: 160 }).notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("payrollRuns_status_idx").on(table.status), index("payrollRuns_posting_idx").on(table.postingDate)],
);

export const payrollApproverRoleAssignments = mysqlTable(
  "payrollApproverRoleAssignments",
  {
    id: int("id").autoincrement().primaryKey(),
    accountOpenId: varchar("accountOpenId", { length: 160 }).notNull().unique(),
    displayName: varchar("displayName", { length: 160 }).notNull(),
    payrollRole: mysqlEnum("payrollRole", ["payroll_ops", "people_finance", "finance_controller"]).notNull(),
    active: int("active").notNull().default(1),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("payrollApproverRole_idx").on(table.payrollRole, table.active)],
);

export const payrollRunApprovals = mysqlTable(
  "payrollRunApprovals",
  {
    id: int("id").autoincrement().primaryKey(),
    approvalCode: varchar("approvalCode", { length: 48 }).notNull().unique(),
    payrollRunId: int("payrollRunId").notNull().references(() => payrollRuns.id, { onDelete: "cascade" }),
    tierLevel: int("tierLevel").notNull().default(1),
    requiredRole: mysqlEnum("requiredRole", ["people_finance", "finance_controller"]).notNull().default("people_finance"),
    status: mysqlEnum("status", ["pending", "approved", "rejected"]).notNull().default("pending"),
    requestedBy: varchar("requestedBy", { length: 160 }).notNull(),
    requestedAt: timestamp("requestedAt").notNull().defaultNow(),
    decidedBy: varchar("decidedBy", { length: 160 }),
    decidedAt: timestamp("decidedAt"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("payrollApprovals_run_idx").on(table.payrollRunId), index("payrollApprovals_status_idx").on(table.status), index("payrollApprovals_tier_idx").on(table.payrollRunId, table.tierLevel)],
);

export const payrollCloseAuditEvents = mysqlTable(
  "payrollCloseAuditEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    eventCode: varchar("eventCode", { length: 48 }).notNull().unique(),
    payrollRunId: int("payrollRunId").notNull().references(() => payrollRuns.id, { onDelete: "cascade" }),
    eventType: mysqlEnum("eventType", ["run_created", "approval_requested", "approval_approved", "approval_rejected", "run_posted", "salary_slips_issued"]).notNull(),
    tierLevel: int("tierLevel"),
    title: varchar("title", { length: 180 }).notNull(),
    detail: varchar("detail", { length: 320 }).notNull(),
    actorName: varchar("actorName", { length: 160 }).notNull(),
    actorRole: varchar("actorRole", { length: 64 }).notNull(),
    occurredAt: timestamp("occurredAt").notNull().defaultNow(),
  },
  table => [index("payrollCloseAudit_run_idx").on(table.payrollRunId), index("payrollCloseAudit_occurred_idx").on(table.occurredAt)],
);

export const payrollSalarySlips = mysqlTable(
  "payrollSalarySlips",
  {
    id: int("id").autoincrement().primaryKey(),
    slipCode: varchar("slipCode", { length: 48 }).notNull().unique(),
    payrollRunId: int("payrollRunId").notNull().references(() => payrollRuns.id, { onDelete: "cascade" }),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    basePay: int("basePay").notNull(),
    allowances: int("allowances").notNull().default(0),
    deductions: int("deductions").notNull().default(0),
    netPay: int("netPay").notNull(),
    attendanceDays: int("attendanceDays").notNull().default(0),
    issuedAt: timestamp("issuedAt").notNull().defaultNow(),
  },
  table => [index("payrollSlips_run_idx").on(table.payrollRunId), index("payrollSlips_employee_idx").on(table.employeeProfileId)],
);

export const payrollTaxSlabs = mysqlTable(
  "payrollTaxSlabs",
  {
    id: int("id").autoincrement().primaryKey(),
    slabCode: varchar("slabCode", { length: 48 }).notNull().unique(),
    fiscalYear: varchar("fiscalYear", { length: 32 }).notNull(),
    incomeRange: varchar("incomeRange", { length: 120 }).notNull(),
    rate: int("rate").notNull(),
    exemptionLimit: int("exemptionLimit").notNull().default(0),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  table => [index("payrollTaxSlabs_year_idx").on(table.fiscalYear)],
);

export const payrollTaxDeclarations = mysqlTable(
  "payrollTaxDeclarations",
  {
    id: int("id").autoincrement().primaryKey(),
    declarationCode: varchar("declarationCode", { length: 48 }).notNull().unique(),
    employeeProfileId: int("employeeProfileId").notNull().references(() => employeeProfiles.id, { onDelete: "cascade" }),
    fiscalYear: varchar("fiscalYear", { length: 32 }).notNull(),
    category: varchar("category", { length: 160 }).notNull(),
    amount: int("amount").notNull(),
    status: mysqlEnum("status", ["submitted", "verified", "needs_evidence"]).notNull().default("submitted"),
    reviewedBy: varchar("reviewedBy", { length: 160 }),
    reviewedAt: timestamp("reviewedAt"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow().onUpdateNow(),
  },
  table => [index("payrollDeclarations_employee_idx").on(table.employeeProfileId), index("payrollDeclarations_status_idx").on(table.status)],
);

export type PayrollSalaryStructure = typeof payrollSalaryStructures.$inferSelect;
export type PayrollSalaryAssignment = typeof payrollSalaryAssignments.$inferSelect;
export type PayrollRun = typeof payrollRuns.$inferSelect;
export type PayrollRunApproval = typeof payrollRunApprovals.$inferSelect;
export type PayrollCloseAuditEvent = typeof payrollCloseAuditEvents.$inferSelect;
export type PayrollSalarySlip = typeof payrollSalarySlips.$inferSelect;
export type PayrollTaxSlab = typeof payrollTaxSlabs.$inferSelect;
export type PayrollTaxDeclaration = typeof payrollTaxDeclarations.$inferSelect;
