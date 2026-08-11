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
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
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
