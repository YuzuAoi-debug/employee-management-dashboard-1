import { and, desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  employeeAuditEvents,
  employeeProfiles,
  employeeWorkflowRequests,
  type EmployeeAuditEvent,
  type EmployeeProfile,
  type EmployeeWorkflowRequest,
} from "../drizzle/schema";
import { getDb } from "./db";

export type EmployeeDraftInput = {
  name: string;
  role: string;
  department: string;
  location: string;
  status: "Active" | "On leave" | "Probation" | "Remote";
  payGrade: string;
  phone: string;
  personalEmail: string;
  homeAddress: string;
  taxpayerIdMasked: string;
};

export type WorkflowDraftInput =
  | { type: "transfer"; employeeId: string; department: string; location: string; workMode: "On-site" | "Hybrid" | "Remote"; effectiveDate: string; reason: string }
  | { type: "promotion"; employeeId: string; role: string; payGrade: string; effectiveDate: string; rationale: string };

const statusToClient = { active: "Active", on_leave: "On leave", probation: "Probation", remote: "Remote" } as const;
const statusToDatabase = { Active: "active", "On leave": "on_leave", Probation: "probation", Remote: "remote" } as const;
const workModeToClient = { on_site: "On-site", hybrid: "Hybrid", remote: "Remote" } as const;
const workModeToDatabase = { "On-site": "on_site", Hybrid: "hybrid", Remote: "remote" } as const;
const employmentTypeToClient = { full_time: "Full-time", part_time: "Part-time", contractor: "Contractor" } as const;
const requestStatusToClient = { pending: "Pending", approved: "Approved", rejected: "Rejected" } as const;

function displayDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(value);
}

function displayDateTime(value: Date) {
  return `${displayDate(value)} · ${new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }).format(value)}`;
}

function initialsFromName(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "EO";
}

function workEmailFromName(name: string) {
  return `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "")}@northstar.co`;
}

function actorName(name?: string | null) {
  return name?.trim() || "People Ops";
}

export function toClientEmployee(profile: EmployeeProfile, events: EmployeeAuditEvent[]) {
  return {
    id: profile.employeeCode,
    name: profile.name,
    initials: profile.initials,
    role: profile.role,
    department: profile.department,
    location: profile.location,
    status: statusToClient[profile.status],
    joined: displayDate(profile.joinedAt),
    email: profile.workEmail,
    personalEmail: profile.personalEmail,
    phone: profile.phone,
    homeAddress: profile.homeAddress,
    payGrade: profile.payGrade,
    employmentType: employmentTypeToClient[profile.employmentType],
    taxpayerIdMasked: profile.taxpayerIdMasked,
    emergencyContactName: profile.emergencyContactName,
    emergencyContactRelationship: profile.emergencyContactRelationship,
    emergencyContactPhone: profile.emergencyContactPhone,
    costCenter: profile.costCenter,
    probationEnd: profile.probationEnd,
    lastReview: profile.lastReview,
    manager: profile.manager,
    workMode: workModeToClient[profile.workMode],
    auditTrail: events.map(event => ({
      id: event.auditCode,
      requestId: event.requestCode ?? undefined,
      type: event.type,
      status: requestStatusToClient[event.status],
      date: displayDate(event.occurredAt),
      title: event.title,
      detail: event.detail,
      actor: event.actor,
      decidedAt: event.decidedAt ? displayDateTime(event.decidedAt) : undefined,
      decidedBy: event.decidedBy ?? undefined,
    })),
  };
}

function toClientRequest(request: EmployeeWorkflowRequest, employeeName: string, employeeCode: string) {
  return {
    id: request.requestCode,
    type: request.type,
    employeeId: employeeCode,
    employeeName,
    status: requestStatusToClient[request.status],
    requestedAt: displayDateTime(request.requestedAt),
    requestedBy: request.requestedBy,
    effectiveDate: request.effectiveDate.toISOString().slice(0, 10),
    summary: request.summary,
    reason: request.reason ?? undefined,
    rationale: request.rationale ?? undefined,
    department: request.targetDepartment ?? undefined,
    location: request.targetLocation ?? undefined,
    workMode: request.targetWorkMode ? workModeToClient[request.targetWorkMode] : undefined,
    role: request.targetRole ?? undefined,
    payGrade: request.targetPayGrade ?? undefined,
    decidedAt: request.decidedAt ? displayDateTime(request.decidedAt) : undefined,
    decidedBy: request.decidedBy ?? undefined,
  };
}

async function requireDatabase() {
  const db = await getDb();
  if (!db) throw new Error("Employee Status Management database is unavailable");
  return db;
}

const seedProfiles = [
  { employeeCode: "EMP-1024", name: "Amara Okafor", initials: "AO", role: "Product Designer", department: "Design", location: "Lagos", status: "active" as const, joinedAt: new Date("2023-02-12T09:00:00Z"), workEmail: "amara.okafor@northstar.co", personalEmail: "amara.okafor@gmail.com", phone: "+234 803 555 0142", homeAddress: "14 Adeola Odeku Street, Victoria Island, Lagos", payGrade: "P4 · IC", employmentType: "full_time" as const, taxpayerIdMasked: "•••• •••• 4821", emergencyContactName: "Nneka Okafor", emergencyContactRelationship: "Sister", emergencyContactPhone: "+234 805 555 0197", costCenter: "DSN-04", probationEnd: "Completed", lastReview: "Mar 18, 2026", manager: "Maya Chen", workMode: "hybrid" as const },
  { employeeCode: "EMP-1019", name: "Julian Laurent", initials: "JL", role: "Senior Engineer", department: "Engineering", location: "Paris", status: "remote" as const, joinedAt: new Date("2022-08-28T09:00:00Z"), workEmail: "julian.laurent@northstar.co", personalEmail: "julian.laurent@gmail.com", phone: "+33 6 12 45 78 21", homeAddress: "28 Rue du Faubourg, 75010 Paris, France", payGrade: "P6 · IC", employmentType: "full_time" as const, taxpayerIdMasked: "•••• •••• 9034", emergencyContactName: "Camille Laurent", emergencyContactRelationship: "Partner", emergencyContactPhone: "+33 6 44 20 11 08", costCenter: "ENG-02", probationEnd: "Completed", lastReview: "Feb 11, 2026", manager: "Priya Raman", workMode: "remote" as const },
  { employeeCode: "EMP-1042", name: "Maya Chen", initials: "MC", role: "VP, People & Culture", department: "People", location: "Singapore", status: "active" as const, joinedAt: new Date("2021-05-06T09:00:00Z"), workEmail: "maya.chen@northstar.co", personalEmail: "maya.chen@gmail.com", phone: "+65 8123 9042", homeAddress: "78 River Valley Road, Singapore 248375", payGrade: "E2 · Executive", employmentType: "full_time" as const, taxpayerIdMasked: "•••• •••• 1176", emergencyContactName: "Daniel Chen", emergencyContactRelationship: "Brother", emergencyContactPhone: "+65 8771 2288", costCenter: "PPL-01", probationEnd: "Completed", lastReview: "Jan 27, 2026", manager: "Elliot Harper", workMode: "hybrid" as const },
  { employeeCode: "EMP-1068", name: "Theo Martins", initials: "TM", role: "Account Executive", department: "Revenue", location: "Lisbon", status: "probation" as const, joinedAt: new Date("2026-01-08T09:00:00Z"), workEmail: "theo.martins@northstar.co", personalEmail: "theo.martins@gmail.com", phone: "+351 912 441 208", homeAddress: "22 Rua da Boavista, 1200-067 Lisbon, Portugal", payGrade: "P3 · IC", employmentType: "full_time" as const, taxpayerIdMasked: "•••• •••• 6540", emergencyContactName: "Ines Martins", emergencyContactRelationship: "Mother", emergencyContactPhone: "+351 917 332 087", costCenter: "REV-06", probationEnd: "Jul 08, 2026", lastReview: "Pending first review", manager: "Noah Williams", workMode: "on_site" as const },
  { employeeCode: "EMP-1033", name: "Sofia Alvarez", initials: "SA", role: "Customer Success Lead", department: "Customer Success", location: "Mexico City", status: "on_leave" as const, joinedAt: new Date("2023-11-19T09:00:00Z"), workEmail: "sofia.alvarez@northstar.co", personalEmail: "sofia.alvarez@gmail.com", phone: "+52 55 5550 1824", homeAddress: "18 Calle Colima, Roma Norte, CDMX 06700", payGrade: "P5 · IC", employmentType: "full_time" as const, taxpayerIdMasked: "•••• •••• 7388", emergencyContactName: "Mateo Alvarez", emergencyContactRelationship: "Partner", emergencyContactPhone: "+52 55 5550 4401", costCenter: "CSX-03", probationEnd: "Completed", lastReview: "Apr 02, 2026", manager: "Noah Williams", workMode: "hybrid" as const },
  { employeeCode: "EMP-1007", name: "Elliot Harper", initials: "EH", role: "Chief Operating Officer", department: "Operations", location: "London", status: "active" as const, joinedAt: new Date("2020-03-14T09:00:00Z"), workEmail: "elliot.harper@northstar.co", personalEmail: "elliot.harper@gmail.com", phone: "+44 7700 900 412", homeAddress: "9 Wapping High Street, London E1W 1NR, UK", payGrade: "E1 · Executive", employmentType: "full_time" as const, taxpayerIdMasked: "•••• •••• 2905", emergencyContactName: "Harper Family Office", emergencyContactRelationship: "Office contact", emergencyContactPhone: "+44 20 7946 0321", costCenter: "OPS-01", probationEnd: "Completed", lastReview: "Dec 12, 2025", manager: "Board", workMode: "hybrid" as const },
];

export async function ensureEmployeeStatusSeeded() {
  const db = await requireDatabase();
  const existing = await db.select({ id: employeeProfiles.id }).from(employeeProfiles).limit(1);
  if (existing.length) return;

  await db.insert(employeeProfiles).values(seedProfiles);
  const profiles = await db.select().from(employeeProfiles);
  const profileId = new Map(profiles.map(profile => [profile.employeeCode, profile.id]));
  const profile = (code: string) => profileId.get(code)!;

  await db.insert(employeeWorkflowRequests).values([
    { requestCode: "WR-120", employeeProfileId: profile("EMP-1033"), type: "transfer", status: "pending", requestedAt: new Date("2026-06-17T10:12:00Z"), requestedBy: "Noah Williams", effectiveDate: new Date("2026-06-24T00:00:00Z"), summary: "Customer Success → People · Mexico City", reason: "Rebalance employee relations and customer advocacy coverage.", targetDepartment: "People", targetLocation: "Mexico City", targetWorkMode: "hybrid" },
    { requestCode: "WR-118", employeeProfileId: profile("EMP-1024"), type: "promotion", status: "approved", requestedAt: new Date("2026-06-09T15:40:00Z"), requestedBy: "Maya Chen", effectiveDate: new Date("2026-07-01T00:00:00Z"), summary: "Product Designer → Senior Product Designer · P5 · IC", rationale: "Expanded design systems ownership and cross-functional scope.", targetRole: "Senior Product Designer", targetPayGrade: "P5 · IC", decidedAt: new Date("2026-06-11T09:20:00Z"), decidedBy: "Maya Chen" },
    { requestCode: "WR-117", employeeProfileId: profile("EMP-1019"), type: "promotion", status: "rejected", requestedAt: new Date("2026-06-05T12:18:00Z"), requestedBy: "Priya Raman", effectiveDate: new Date("2026-07-01T00:00:00Z"), summary: "Senior Engineer → Staff Engineer · P7 · IC", rationale: "Role scope is not yet aligned to the Staff Engineer ladder.", targetRole: "Staff Engineer", targetPayGrade: "P7 · IC", decidedAt: new Date("2026-06-07T11:05:00Z"), decidedBy: "Maya Chen" },
  ]);

  await db.insert(employeeAuditEvents).values([
    { auditCode: "AUD-1024-01", requestCode: "WR-118", employeeProfileId: profile("EMP-1024"), type: "promotion", status: "approved", occurredAt: new Date("2026-06-11T09:20:00Z"), title: "Promotion approved", detail: "Product Designer → Senior Product Designer · P5 · IC", actor: "Maya Chen", decidedAt: new Date("2026-06-11T09:20:00Z"), decidedBy: "Maya Chen" },
    { auditCode: "AUD-1024-02", employeeProfileId: profile("EMP-1024"), type: "transfer", status: "approved", occurredAt: new Date("2023-02-12T09:00:00Z"), title: "Joined Design · Lagos", detail: "Initial employee placement recorded.", actor: "People Ops" },
    { auditCode: "AUD-1019-01", requestCode: "WR-117", employeeProfileId: profile("EMP-1019"), type: "promotion", status: "rejected", occurredAt: new Date("2026-06-07T11:05:00Z"), title: "Promotion request declined", detail: "Senior Engineer → Staff Engineer · P7 · IC", actor: "Priya Raman", decidedAt: new Date("2026-06-07T11:05:00Z"), decidedBy: "Maya Chen" },
    { auditCode: "AUD-1033-01", requestCode: "WR-120", employeeProfileId: profile("EMP-1033"), type: "transfer", status: "pending", occurredAt: new Date("2026-06-17T10:12:00Z"), title: "Transfer request submitted", detail: "Customer Success → People · Mexico City", actor: "Noah Williams" },
  ]);
}

export async function listEmployeeStatusProfiles() {
  await ensureEmployeeStatusSeeded();
  const db = await requireDatabase();
  const [profiles, events] = await Promise.all([
    db.select().from(employeeProfiles).orderBy(employeeProfiles.name),
    db.select().from(employeeAuditEvents).orderBy(desc(employeeAuditEvents.occurredAt)),
  ]);
  const eventsByProfile = new Map<number, EmployeeAuditEvent[]>();
  events.forEach(event => eventsByProfile.set(event.employeeProfileId, [...(eventsByProfile.get(event.employeeProfileId) ?? []), event]));
  return profiles.map(profile => toClientEmployee(profile, eventsByProfile.get(profile.id) ?? []));
}

export async function listEmployeeStatusRequests() {
  await ensureEmployeeStatusSeeded();
  const db = await requireDatabase();
  const rows = await db.select({ request: employeeWorkflowRequests, employeeName: employeeProfiles.name, employeeCode: employeeProfiles.employeeCode })
    .from(employeeWorkflowRequests)
    .innerJoin(employeeProfiles, eq(employeeWorkflowRequests.employeeProfileId, employeeProfiles.id))
    .orderBy(desc(employeeWorkflowRequests.requestedAt));
  return rows.map(row => toClientRequest(row.request, row.employeeName, row.employeeCode));
}

async function getProfileByCode(employeeCode: string) {
  const db = await requireDatabase();
  const rows = await db.select().from(employeeProfiles).where(eq(employeeProfiles.employeeCode, employeeCode)).limit(1);
  if (!rows[0]) throw new Error("Employee profile was not found");
  return rows[0];
}

async function getClientProfile(employeeCode: string) {
  const db = await requireDatabase();
  const profile = await getProfileByCode(employeeCode);
  const events = await db.select().from(employeeAuditEvents).where(eq(employeeAuditEvents.employeeProfileId, profile.id)).orderBy(desc(employeeAuditEvents.occurredAt));
  return toClientEmployee(profile, events);
}

export async function createEmployeeStatusProfile(input: EmployeeDraftInput, requestedBy?: string | null) {
  await ensureEmployeeStatusSeeded();
  const db = await requireDatabase();
  const employeeCode = `EMP-${nanoid(7).toUpperCase()}`;
  await db.insert(employeeProfiles).values({
    employeeCode,
    name: input.name,
    initials: initialsFromName(input.name),
    role: input.role,
    department: input.department,
    location: input.location,
    status: statusToDatabase[input.status],
    workEmail: workEmailFromName(input.name),
    personalEmail: input.personalEmail,
    phone: input.phone,
    homeAddress: input.homeAddress,
    payGrade: input.payGrade,
    employmentType: "full_time",
    taxpayerIdMasked: input.taxpayerIdMasked,
    emergencyContactName: "Not provided",
    emergencyContactRelationship: "Not provided",
    emergencyContactPhone: "Not provided",
    costCenter: "TBC",
    probationEnd: "Pending",
    lastReview: "Not yet reviewed",
    manager: actorName(requestedBy),
    workMode: "hybrid",
  });
  return getClientProfile(employeeCode);
}

export async function updateEmployeeStatusProfile(employeeCode: string, input: EmployeeDraftInput) {
  await ensureEmployeeStatusSeeded();
  const db = await requireDatabase();
  await getProfileByCode(employeeCode);
  await db.update(employeeProfiles).set({
    name: input.name,
    initials: initialsFromName(input.name),
    role: input.role,
    department: input.department,
    location: input.location,
    status: statusToDatabase[input.status],
    personalEmail: input.personalEmail,
    phone: input.phone,
    homeAddress: input.homeAddress,
    payGrade: input.payGrade,
    taxpayerIdMasked: input.taxpayerIdMasked,
  }).where(eq(employeeProfiles.employeeCode, employeeCode));
  return getClientProfile(employeeCode);
}

export async function createEmployeeWorkflowRequest(input: WorkflowDraftInput, requestedBy?: string | null) {
  await ensureEmployeeStatusSeeded();
  const db = await requireDatabase();
  const profile = await getProfileByCode(input.employeeId);
  const requestCode = `WR-${nanoid(7).toUpperCase()}`;
  const requestValues = input.type === "transfer"
    ? { requestCode, employeeProfileId: profile.id, type: "transfer" as const, status: "pending" as const, requestedBy: actorName(requestedBy), effectiveDate: new Date(input.effectiveDate), summary: `${profile.department} → ${input.department} · ${input.location}`, reason: input.reason, targetDepartment: input.department, targetLocation: input.location, targetWorkMode: workModeToDatabase[input.workMode] }
    : { requestCode, employeeProfileId: profile.id, type: "promotion" as const, status: "pending" as const, requestedBy: actorName(requestedBy), effectiveDate: new Date(input.effectiveDate), summary: `${profile.role} → ${input.role} · ${input.payGrade}`, rationale: input.rationale, targetRole: input.role, targetPayGrade: input.payGrade };
  await db.insert(employeeWorkflowRequests).values(requestValues);
  await db.insert(employeeAuditEvents).values({
    auditCode: `AUD-${nanoid(8).toUpperCase()}`,
    requestCode,
    employeeProfileId: profile.id,
    type: input.type,
    status: "pending",
    title: `${input.type === "transfer" ? "Transfer" : "Promotion"} request submitted`,
    detail: requestValues.summary,
    actor: actorName(requestedBy),
  });
  const created = (await db.select().from(employeeWorkflowRequests).where(eq(employeeWorkflowRequests.requestCode, requestCode)).limit(1))[0]!;
  return { request: toClientRequest(created, profile.name, profile.employeeCode), employee: await getClientProfile(profile.employeeCode) };
}

export async function decideEmployeeWorkflowRequest(requestCode: string, decision: "Approved" | "Rejected", decidedBy?: string | null) {
  await ensureEmployeeStatusSeeded();
  const db = await requireDatabase();
  const rows = await db.select({ request: employeeWorkflowRequests, profile: employeeProfiles })
    .from(employeeWorkflowRequests)
    .innerJoin(employeeProfiles, eq(employeeWorkflowRequests.employeeProfileId, employeeProfiles.id))
    .where(eq(employeeWorkflowRequests.requestCode, requestCode)).limit(1);
  const record = rows[0];
  if (!record) throw new Error("Workflow request was not found");
  const status = decision === "Approved" ? "approved" as const : "rejected" as const;
  if (record.request.status !== "pending") {
    if (record.request.status === status) {
      return { request: toClientRequest(record.request, record.profile.name, record.profile.employeeCode), employee: await getClientProfile(record.profile.employeeCode) };
    }
    throw new Error("Only pending requests can be decided");
  }

  const decidedAt = new Date();
  const reviewer = actorName(decidedBy);
  await db.update(employeeWorkflowRequests).set({ status, decidedAt, decidedBy: reviewer }).where(eq(employeeWorkflowRequests.requestCode, requestCode));
  await db.update(employeeAuditEvents).set({
    status,
    decidedAt,
    decidedBy: reviewer,
    title: `${record.request.type === "transfer" ? "Transfer" : "Promotion"} request ${status}`,
  }).where(and(eq(employeeAuditEvents.requestCode, requestCode), eq(employeeAuditEvents.employeeProfileId, record.profile.id)));

  if (status === "approved") {
    const profileUpdate = record.request.type === "transfer"
      ? { department: record.request.targetDepartment ?? record.profile.department, location: record.request.targetLocation ?? record.profile.location, workMode: record.request.targetWorkMode ?? record.profile.workMode }
      : { role: record.request.targetRole ?? record.profile.role, payGrade: record.request.targetPayGrade ?? record.profile.payGrade, lastReview: displayDate(record.request.effectiveDate) };
    await db.update(employeeProfiles).set(profileUpdate).where(eq(employeeProfiles.id, record.profile.id));
  }

  const updated = (await db.select().from(employeeWorkflowRequests).where(eq(employeeWorkflowRequests.requestCode, requestCode)).limit(1))[0]!;
  return { request: toClientRequest(updated, record.profile.name, record.profile.employeeCode), employee: await getClientProfile(record.profile.employeeCode) };
}
