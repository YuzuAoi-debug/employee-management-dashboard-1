import { and, asc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  attendanceDailyRecords,
  attendanceLeaveRequests,
  attendanceProtocolReviews,
  attendanceShiftAssignments,
  attendanceShiftProtocols,
  attendanceShiftTemplates,
  employeeProfiles,
} from "../drizzle/schema";
import { getDb } from "./db";
import { listEmployeeStatusProfiles } from "./employeeStatus";

type AttendanceStatus = "Present" | "Remote" | "Late" | "On leave" | "Absent";
type LeaveStatus = "Pending" | "Approved" | "Rejected";
type ShiftState = "Scheduled" | "On leave" | "Open";
type ProtocolStatus = "Active" | "Draft";

const attendanceStatusToDb = { Present: "present", Remote: "remote", Late: "late", "On leave": "on_leave", Absent: "absent" } as const;
const attendanceStatusToClient = { present: "Present", remote: "Remote", late: "Late", on_leave: "On leave", absent: "Absent" } as const;
const workModeToDb = { "On-site": "on_site", Hybrid: "hybrid", Remote: "remote" } as const;
const workModeToClient = { on_site: "On-site", hybrid: "Hybrid", remote: "Remote" } as const;
const leaveStatusToDb = { Pending: "pending", Approved: "approved", Rejected: "rejected" } as const;
const leaveStatusToClient = { pending: "Pending", approved: "Approved", rejected: "Rejected" } as const;
const shiftStateToDb = { Scheduled: "scheduled", "On leave": "on_leave", Open: "open" } as const;
const shiftStateToClient = { scheduled: "Scheduled", on_leave: "On leave", open: "Open" } as const;
const protocolStatusToDb = { Active: "active", Draft: "draft" } as const;
const protocolStatusToClient = { active: "Active", draft: "Draft" } as const;

function toDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

function displayDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(value);
}

function actorName(name?: string | null) {
  return name?.trim() || "People Ops";
}

async function requireDatabase() {
  const db = await getDb();
  if (!db) throw new Error("Attendance Log/Management database is unavailable");
  return db;
}

async function ensureAttendanceSeeds() {
  await listEmployeeStatusProfiles();
  const db = await requireDatabase();
  const profiles = await db.select().from(employeeProfiles).orderBy(asc(employeeProfiles.id));
  if (!profiles.length) return;

  const templateRows = await db.select().from(attendanceShiftTemplates);
  if (!templateRows.length) {
    await db.insert(attendanceShiftTemplates).values([
      { templateCode: "shift-core", name: "Core coverage", shortCode: "CORE", timeRange: "09:00–18:00", location: "HQ / Hybrid", minimumStaff: 3, tone: "ink" },
      { templateCode: "shift-early", name: "Early coverage", shortCode: "EARLY", timeRange: "07:00–16:00", location: "HQ", minimumStaff: 2, tone: "mint" },
      { templateCode: "shift-late", name: "Late coverage", shortCode: "LATE", timeRange: "11:00–20:00", location: "Remote", minimumStaff: 2, tone: "butter" },
      { templateCode: "shift-flex", name: "Flexible coverage", shortCode: "FLEX", timeRange: "10:00–19:00", location: "Hybrid", minimumStaff: 1, tone: "coral" },
    ]);
  }

  const dailyRows = await db.select().from(attendanceDailyRecords);
  if (!dailyRows.length) {
    const statuses: AttendanceStatus[] = ["Present", "Remote", "Late", "Present", "On leave", "Present"];
    await db.insert(attendanceDailyRecords).values(profiles.slice(0, 6).map((profile, index) => ({
      recordCode: `ATT-20260618-${profile.employeeCode}`,
      employeeProfileId: profile.id,
      attendanceDate: "2026-06-18",
      status: attendanceStatusToDb[statuses[index] ?? "Present"],
      workMode: profile.workMode,
      checkIn: statuses[index] === "On leave" ? null : index === 2 ? "09:27" : "08:56",
      checkOut: statuses[index] === "On leave" ? null : "18:04",
      workDuration: statuses[index] === "On leave" ? "—" : index === 2 ? "08h 23m" : "09h 08m",
      note: statuses[index] === "Late" ? "Transit advisory confirmed." : statuses[index] === "On leave" ? "Approved leave." : null,
    })));
  }

  const leaveRows = await db.select().from(attendanceLeaveRequests);
  if (!leaveRows.length) {
    const source = profiles.slice(0, 4);
    await db.insert(attendanceLeaveRequests).values(source.map((profile, index) => ({
      requestCode: `LEAVE-${index + 1}`,
      employeeProfileId: profile.id,
      leaveType: ["Annual leave", "Sick leave", "Personal leave", "Annual leave"][index] ?? "Annual leave",
      startDate: toDate(["2026-06-24", "2026-06-26", "2026-06-30", "2026-07-03"][index] ?? "2026-06-24"),
      endDate: toDate(["2026-06-25", "2026-06-26", "2026-07-01", "2026-07-03"][index] ?? "2026-06-24"),
      schedule: ["Jun 24–25 · 2 days", "Jun 26 · 1 day", "Jun 30–Jul 01 · 2 days", "Jul 03 · 1 day"][index] ?? "Jun 24 · 1 day",
      remainingDays: [11, 7, 10, 9][index] ?? 8,
      status: (index === 1 ? "approved" : index === 2 ? "rejected" : "pending") as "pending" | "approved" | "rejected",
      reason: "Seeded Attendance Log/Management request.",
      decidedAt: index > 0 ? new Date("2026-06-16T08:00:00.000Z") : null,
      decidedBy: index > 0 ? "People Ops" : null,
    })));
  }

  const protocolRows = await db.select().from(attendanceShiftProtocols);
  if (!protocolRows.length) {
    await db.insert(attendanceShiftProtocols).values([
      { protocolCode: "protocol-open", name: "Opening shift handover", audience: "Site and operations leads", cadence: "Every opening shift", owner: "Operations", gracePeriod: "15 minutes", escalation: "Escalate missed handovers to the duty manager.", description: "Confirm safe handover, coverage ownership, and priority work before the opening shift begins.", checklistJson: JSON.stringify(["Review overnight exceptions", "Confirm minimum coverage", "Assign first-response owner"]), status: "active" },
      { protocolCode: "protocol-close", name: "Closing shift handover", audience: "Site and operations leads", cadence: "Every closing shift", owner: "Operations", gracePeriod: "20 minutes", escalation: "Escalate unresolved operational risks to the next shift lead.", description: "Document unresolved work and explicitly hand off ownership before closure.", checklistJson: JSON.stringify(["Log unresolved work", "Confirm next-shift coverage", "Close the daily handover note"]), status: "active" },
      { protocolCode: "protocol-leave", name: "Leave coverage protocol", audience: "People Ops and managers", cadence: "When leave is approved", owner: "People Ops", gracePeriod: "One business day", escalation: "Escalate unfilled critical coverage to the department head.", description: "Coordinate roster coverage as soon as a leave decision affects a scheduled shift.", checklistJson: JSON.stringify(["Review affected shifts", "Offer reassignment", "Confirm employee notice"]), status: "draft" },
    ]);
  }

  const assignmentRows = await db.select().from(attendanceShiftAssignments);
  if (!assignmentRows.length) {
    const templates = await db.select().from(attendanceShiftTemplates).orderBy(asc(attendanceShiftTemplates.id));
    const dates = ["2026-06-15", "2026-06-16", "2026-06-17", "2026-06-18", "2026-06-19"];
    const values = profiles.slice(0, 6).flatMap((profile, personIndex) => dates.map((shiftDate, dayIndex) => ({
      assignmentCode: `SHIFT-${profile.employeeCode}-${shiftDate}`,
      employeeProfileId: profile.id,
      shiftTemplateId: templates[(personIndex + dayIndex) % templates.length]!.id,
      shiftDate,
      state: (personIndex === 4 && dayIndex === 3 ? "on_leave" : "scheduled") as "on_leave" | "scheduled",
      note: personIndex === 2 && dayIndex === 2 ? "Coverage handover at 16:00." : null,
    })));
    await db.insert(attendanceShiftAssignments).values(values);
  }
}

async function profileByCode(employeeId: string) {
  const db = await requireDatabase();
  const [profile] = await db.select().from(employeeProfiles).where(eq(employeeProfiles.employeeCode, employeeId)).limit(1);
  if (!profile) throw new Error("Employee profile was not found");
  return profile;
}

export async function listAttendanceDailyLogs(date: string) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const rows = await db.select({ record: attendanceDailyRecords, profile: employeeProfiles }).from(attendanceDailyRecords).innerJoin(employeeProfiles, eq(attendanceDailyRecords.employeeProfileId, employeeProfiles.id)).where(eq(attendanceDailyRecords.attendanceDate, date)).orderBy(asc(employeeProfiles.name));
  return rows.map(({ record, profile }) => ({
    id: record.recordCode,
    employeeId: profile.employeeCode,
    employee: profile.name,
    department: profile.department,
    status: attendanceStatusToClient[record.status],
    workMode: workModeToClient[record.workMode],
    checkIn: record.checkIn ?? "—",
    checkOut: record.checkOut ?? "—",
    duration: record.workDuration ?? "—",
    note: record.note ?? "",
  }));
}

export async function saveAttendanceDailyLog(input: { employeeId: string; date: string; status: AttendanceStatus; workMode: "On-site" | "Hybrid" | "Remote"; checkIn?: string; checkOut?: string; duration?: string; note?: string }) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const profile = await profileByCode(input.employeeId);
  const [existing] = await db.select().from(attendanceDailyRecords).where(eq(attendanceDailyRecords.recordCode, `ATT-${input.date.replaceAll("-", "")}-${profile.employeeCode}`)).limit(1);
  const values = { status: attendanceStatusToDb[input.status], workMode: workModeToDb[input.workMode], checkIn: input.checkIn ?? null, checkOut: input.checkOut ?? null, workDuration: input.duration ?? null, note: input.note ?? null } as const;
  if (existing) await db.update(attendanceDailyRecords).set(values).where(eq(attendanceDailyRecords.id, existing.id));
  else await db.insert(attendanceDailyRecords).values({ recordCode: `ATT-${input.date.replaceAll("-", "")}-${profile.employeeCode}`, employeeProfileId: profile.id, attendanceDate: input.date, ...values });
  return listAttendanceDailyLogs(input.date);
}

export async function listAttendanceCalendarSummary(month: string) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const records = await db.select().from(attendanceDailyRecords);
  const summaries = new Map<string, { logged: number; exceptions: number }>();

  for (const record of records) {
    if (!record.attendanceDate.startsWith(`${month}-`)) continue;
    const current = summaries.get(record.attendanceDate) ?? { logged: 0, exceptions: 0 };
    current.logged += 1;
    if (record.status === "late" || record.status === "absent" || record.status === "on_leave") current.exceptions += 1;
    summaries.set(record.attendanceDate, current);
  }

  return Array.from(summaries.entries())
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([date, summary]) => ({ date, ...summary }));
}

export async function listAttendanceLeaveRequests() {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const rows = await db.select({ request: attendanceLeaveRequests, profile: employeeProfiles }).from(attendanceLeaveRequests).innerJoin(employeeProfiles, eq(attendanceLeaveRequests.employeeProfileId, employeeProfiles.id)).orderBy(asc(attendanceLeaveRequests.startDate));
  return rows.map(({ request, profile }) => ({ id: request.requestCode, employeeId: profile.employeeCode, employee: profile.name, department: profile.department, type: request.leaveType, schedule: request.schedule, remaining: request.remainingDays, status: leaveStatusToClient[request.status], reason: request.reason ?? "" }));
}

export async function createAttendanceLeaveRequest(input: { employeeId: string; type: string; startDate: string; endDate: string; remaining: number; reason?: string }) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const profile = await profileByCode(input.employeeId);
  const startDate = toDate(input.startDate);
  const endDate = toDate(input.endDate);
  if (endDate < startDate) throw new Error("The leave end date must be on or after the start date");

  const dayCount = Math.floor((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1;
  const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const schedule = `${dateFormat.format(startDate)}${input.startDate === input.endDate ? "" : `–${dateFormat.format(endDate)}`} · ${dayCount} day${dayCount === 1 ? "" : "s"}`;
  const requestCode = `LEAVE-${nanoid(10).toUpperCase()}`;
  await db.insert(attendanceLeaveRequests).values({
    requestCode,
    employeeProfileId: profile.id,
    leaveType: input.type.trim(),
    startDate,
    endDate,
    schedule,
    remainingDays: input.remaining,
    status: "pending",
    reason: input.reason?.trim() || null,
  });
  const created = (await listAttendanceLeaveRequests()).find((request) => request.id === requestCode);
  if (!created) throw new Error("Leave request could not be created");
  return created;
}

export async function decideAttendanceLeaveRequest(requestId: string, status: Exclude<LeaveStatus, "Pending">, actor?: string | null) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const [request] = await db.select().from(attendanceLeaveRequests).where(eq(attendanceLeaveRequests.requestCode, requestId)).limit(1);
  if (!request) throw new Error("Leave request was not found");
  const next = leaveStatusToDb[status];
  if (request.status !== "pending" && request.status !== next) throw new Error("Only pending leave requests can be re-decided");
  if (request.status === "pending") await db.update(attendanceLeaveRequests).set({ status: next, decidedAt: new Date(), decidedBy: actorName(actor) }).where(eq(attendanceLeaveRequests.id, request.id));
  return listAttendanceLeaveRequests();
}

export async function listAttendanceShiftWorkspace() {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const [templates, assignments] = await Promise.all([
    db.select().from(attendanceShiftTemplates).orderBy(asc(attendanceShiftTemplates.id)),
    db.select({ assignment: attendanceShiftAssignments, profile: employeeProfiles, template: attendanceShiftTemplates }).from(attendanceShiftAssignments).innerJoin(employeeProfiles, eq(attendanceShiftAssignments.employeeProfileId, employeeProfiles.id)).innerJoin(attendanceShiftTemplates, eq(attendanceShiftAssignments.shiftTemplateId, attendanceShiftTemplates.id)).orderBy(asc(attendanceShiftAssignments.shiftDate)),
  ]);
  return {
    employees: (await db.select().from(employeeProfiles).orderBy(asc(employeeProfiles.name))).map((profile) => ({
      id: profile.employeeCode,
      name: profile.name,
      initials: profile.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      department: profile.department,
      workMode: workModeToClient[profile.workMode],
    })),
    templates: templates.map(template => ({ id: template.templateCode, name: template.name, code: template.shortCode, timeRange: template.timeRange, location: template.location, minimumStaff: template.minimumStaff, tone: template.tone })),
    assignments: assignments.map(({ assignment, profile, template }) => ({ id: assignment.assignmentCode, employeeId: profile.employeeCode, date: assignment.shiftDate, shiftId: template.templateCode, state: shiftStateToClient[assignment.state], note: assignment.note ?? "" })),
  };
}

export async function saveAttendanceShiftAssignment(input: { employeeId: string; date: string; shiftId: string; state: ShiftState; note?: string }) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const profile = await profileByCode(input.employeeId);
  const [template] = await db.select().from(attendanceShiftTemplates).where(eq(attendanceShiftTemplates.templateCode, input.shiftId)).limit(1);
  if (!template) throw new Error("Shift template was not found");
  const [existing] = await db.select().from(attendanceShiftAssignments).where(and(eq(attendanceShiftAssignments.employeeProfileId, profile.id), eq(attendanceShiftAssignments.shiftDate, input.date))).limit(1);
  const values = { shiftTemplateId: template.id, state: shiftStateToDb[input.state], note: input.note?.trim() || null } as const;
  if (existing) await db.update(attendanceShiftAssignments).set(values).where(eq(attendanceShiftAssignments.id, existing.id));
  else await db.insert(attendanceShiftAssignments).values({ assignmentCode: `SHIFT-${profile.employeeCode}-${input.date}`, employeeProfileId: profile.id, shiftDate: input.date, ...values });
  return listAttendanceShiftWorkspace();
}

export async function removeAttendanceShiftAssignment(employeeId: string, date: string) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const profile = await profileByCode(employeeId);
  const [existing] = await db.select().from(attendanceShiftAssignments).where(and(eq(attendanceShiftAssignments.employeeProfileId, profile.id), eq(attendanceShiftAssignments.shiftDate, date))).limit(1);
  if (existing) await db.delete(attendanceShiftAssignments).where(eq(attendanceShiftAssignments.id, existing.id));
  return listAttendanceShiftWorkspace();
}

export async function listAttendanceShiftProtocols() {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const rows = await db.select().from(attendanceShiftProtocols).orderBy(asc(attendanceShiftProtocols.name));
  const reviews = await db.select().from(attendanceProtocolReviews);
  return rows.map((protocol) => {
    const protocolReviews = reviews
      .filter((review) => review.protocolId === protocol.id)
      .sort((first, second) => second.reviewedAt.getTime() - first.reviewedAt.getTime());
    return {
      id: protocol.protocolCode,
      code: protocol.protocolCode.toUpperCase(),
      name: protocol.name,
      audience: protocol.audience,
      cadence: protocol.cadence,
      owner: protocol.owner,
      gracePeriod: protocol.gracePeriod,
      escalation: protocol.escalation,
      description: protocol.description,
      checklist: JSON.parse(protocol.checklistJson) as string[],
      status: protocolStatusToClient[protocol.status],
      reviewCount: protocolReviews.length,
      lastReviewedAt: protocolReviews[0]?.reviewedAt ?? null,
    };
  });
}

export async function createAttendanceShiftProtocol(input: { name: string; audience: string; cadence: string; owner: string; gracePeriod: string; escalation: string; description: string; checklist: string[] }) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const checklist = input.checklist.map((item) => item.trim()).filter(Boolean);
  if (!checklist.length) throw new Error("A shift protocol needs at least one checklist item");
  const protocolCode = `protocol-${nanoid(10).toLowerCase()}`;
  await db.insert(attendanceShiftProtocols).values({
    protocolCode,
    name: input.name.trim(),
    audience: input.audience.trim(),
    cadence: input.cadence.trim(),
    owner: input.owner.trim(),
    gracePeriod: input.gracePeriod.trim(),
    escalation: input.escalation.trim(),
    description: input.description.trim(),
    checklistJson: JSON.stringify(checklist),
    status: "draft",
  });
  const created = (await listAttendanceShiftProtocols()).find((protocol) => protocol.id === protocolCode);
  if (!created) throw new Error("Shift protocol could not be created");
  return created;
}

export async function updateAttendanceShiftProtocol(protocolId: string, status: ProtocolStatus) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const [protocol] = await db.select().from(attendanceShiftProtocols).where(eq(attendanceShiftProtocols.protocolCode, protocolId)).limit(1);
  if (!protocol) throw new Error("Shift protocol was not found");
  await db.update(attendanceShiftProtocols).set({ status: protocolStatusToDb[status] }).where(eq(attendanceShiftProtocols.id, protocol.id));
  return listAttendanceShiftProtocols();
}

export async function reviewAttendanceShiftProtocol(protocolId: string, reviewer?: string | null) {
  await ensureAttendanceSeeds();
  const db = await requireDatabase();
  const [protocol] = await db.select().from(attendanceShiftProtocols).where(eq(attendanceShiftProtocols.protocolCode, protocolId)).limit(1);
  if (!protocol) throw new Error("Shift protocol was not found");
  await db.insert(attendanceProtocolReviews).values({ reviewCode: `REVIEW-${nanoid(10)}`, protocolId: protocol.id, reviewedBy: actorName(reviewer) });
  const reviews = await db.select().from(attendanceProtocolReviews).where(eq(attendanceProtocolReviews.protocolId, protocol.id));
  const lastReviewedAt = reviews.reduce<Date | null>((latest, review) => !latest || review.reviewedAt > latest ? review.reviewedAt : latest, null);
  return { protocolId, reviewCount: reviews.length, lastReviewedAt };
}
