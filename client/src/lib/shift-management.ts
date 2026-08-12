import type { Employee } from "@/data/dashboard";

export type ShiftAssignmentState = "Scheduled" | "On leave" | "Open";

export type ShiftTemplate = {
  id: string;
  name: string;
  code: string;
  timeRange: string;
  location: string;
  minimumStaff: number;
  tone: "ink" | "mint" | "butter" | "coral";
};

export type ShiftAssignment = {
  id: string;
  employeeId: string;
  date: string;
  shiftId: string;
  state: ShiftAssignmentState;
  note?: string;
};

export type ShiftCoverage = {
  date: string;
  shiftId: string;
  assigned: number;
  required: number;
  status: "Covered" | "Watch" | "Gap";
};

export const shiftWeekdays = [
  { date: "2026-06-15", day: "Mon", label: "15 Jun" },
  { date: "2026-06-16", day: "Tue", label: "16 Jun" },
  { date: "2026-06-17", day: "Wed", label: "17 Jun" },
  { date: "2026-06-18", day: "Thu", label: "18 Jun" },
  { date: "2026-06-19", day: "Fri", label: "19 Jun" },
] as const;

export const shiftTemplates: ShiftTemplate[] = [
  { id: "shift-core", name: "Core collaboration", code: "CORE", timeRange: "09:00–18:00", location: "On-site / hybrid", minimumStaff: 2, tone: "ink" },
  { id: "shift-flex", name: "Flexible coverage", code: "FLEX", timeRange: "08:00–17:00", location: "Hybrid", minimumStaff: 2, tone: "mint" },
  { id: "shift-remote", name: "Remote Europe", code: "EU-R", timeRange: "08:00–17:00", location: "Remote", minimumStaff: 1, tone: "butter" },
  { id: "shift-support", name: "Customer coverage", code: "COV", timeRange: "10:00–19:00", location: "On-site", minimumStaff: 1, tone: "coral" },
];

export const initialShiftAssignments: ShiftAssignment[] = [
  { id: "SH-001", employeeId: "EMP-1024", date: "2026-06-15", shiftId: "shift-flex", state: "Scheduled" },
  { id: "SH-002", employeeId: "EMP-1024", date: "2026-06-16", shiftId: "shift-flex", state: "Scheduled" },
  { id: "SH-003", employeeId: "EMP-1024", date: "2026-06-17", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-004", employeeId: "EMP-1024", date: "2026-06-18", shiftId: "shift-flex", state: "Scheduled" },
  { id: "SH-005", employeeId: "EMP-1024", date: "2026-06-19", shiftId: "shift-flex", state: "Scheduled" },
  { id: "SH-006", employeeId: "EMP-1019", date: "2026-06-15", shiftId: "shift-remote", state: "Scheduled" },
  { id: "SH-007", employeeId: "EMP-1019", date: "2026-06-16", shiftId: "shift-remote", state: "Scheduled" },
  { id: "SH-008", employeeId: "EMP-1019", date: "2026-06-17", shiftId: "shift-remote", state: "Scheduled" },
  { id: "SH-009", employeeId: "EMP-1019", date: "2026-06-18", shiftId: "shift-remote", state: "Scheduled" },
  { id: "SH-010", employeeId: "EMP-1019", date: "2026-06-19", shiftId: "shift-remote", state: "Scheduled" },
  { id: "SH-011", employeeId: "EMP-1042", date: "2026-06-15", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-012", employeeId: "EMP-1042", date: "2026-06-16", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-013", employeeId: "EMP-1042", date: "2026-06-17", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-014", employeeId: "EMP-1042", date: "2026-06-18", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-015", employeeId: "EMP-1042", date: "2026-06-19", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-016", employeeId: "EMP-1068", date: "2026-06-15", shiftId: "shift-support", state: "Scheduled" },
  { id: "SH-017", employeeId: "EMP-1068", date: "2026-06-16", shiftId: "shift-support", state: "Scheduled" },
  { id: "SH-018", employeeId: "EMP-1068", date: "2026-06-17", shiftId: "shift-support", state: "Scheduled" },
  { id: "SH-019", employeeId: "EMP-1068", date: "2026-06-18", shiftId: "shift-support", state: "Scheduled" },
  { id: "SH-020", employeeId: "EMP-1068", date: "2026-06-19", shiftId: "shift-support", state: "Scheduled" },
  { id: "SH-021", employeeId: "EMP-1033", date: "2026-06-15", shiftId: "shift-flex", state: "On leave", note: "Annual leave" },
  { id: "SH-022", employeeId: "EMP-1033", date: "2026-06-16", shiftId: "shift-flex", state: "On leave", note: "Annual leave" },
  { id: "SH-023", employeeId: "EMP-1033", date: "2026-06-17", shiftId: "shift-flex", state: "On leave", note: "Annual leave" },
  { id: "SH-024", employeeId: "EMP-1033", date: "2026-06-18", shiftId: "shift-flex", state: "On leave", note: "Annual leave" },
  { id: "SH-025", employeeId: "EMP-1033", date: "2026-06-19", shiftId: "shift-flex", state: "On leave", note: "Annual leave" },
  { id: "SH-026", employeeId: "EMP-1007", date: "2026-06-15", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-027", employeeId: "EMP-1007", date: "2026-06-16", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-028", employeeId: "EMP-1007", date: "2026-06-17", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-029", employeeId: "EMP-1007", date: "2026-06-18", shiftId: "shift-core", state: "Scheduled" },
  { id: "SH-030", employeeId: "EMP-1007", date: "2026-06-19", shiftId: "shift-core", state: "Scheduled" },
];

export function getAssignment(assignments: ShiftAssignment[], employeeId: string, date: string) {
  return assignments.find((assignment) => assignment.employeeId === employeeId && assignment.date === date);
}

export function upsertShiftAssignment(assignments: ShiftAssignment[], assignment: Omit<ShiftAssignment, "id"> & { id?: string }) {
  const current = getAssignment(assignments, assignment.employeeId, assignment.date);
  const nextAssignment: ShiftAssignment = { id: current?.id ?? assignment.id ?? `SH-${Date.now()}`, ...assignment };
  return current
    ? assignments.map((item) => item.id === current.id ? nextAssignment : item)
    : [...assignments, nextAssignment];
}

export function removeShiftAssignment(assignments: ShiftAssignment[], employeeId: string, date: string) {
  return assignments.filter((assignment) => assignment.employeeId !== employeeId || assignment.date !== date);
}

export function getShiftCoverage(assignments: ShiftAssignment[], templates = shiftTemplates): ShiftCoverage[] {
  return shiftWeekdays.flatMap(({ date }) => templates.map((template) => {
    const assigned = assignments.filter((assignment) => assignment.date === date && assignment.shiftId === template.id && assignment.state === "Scheduled").length;
    const status = assigned < template.minimumStaff ? "Gap" : assigned === template.minimumStaff ? "Watch" : "Covered";
    return { date, shiftId: template.id, assigned, required: template.minimumStaff, status };
  }));
}

export function getShiftAssignmentSummary(assignments: ShiftAssignment[], workforce: Pick<Employee, "id">[], templates = shiftTemplates) {
  const coverage = getShiftCoverage(assignments, templates);
  return {
    scheduled: assignments.filter((assignment) => assignment.state === "Scheduled").length,
    onLeave: assignments.filter((assignment) => assignment.state === "On leave").length,
    gaps: coverage.filter((item) => item.status === "Gap").length,
    staffedPeople: new Set(assignments.filter((assignment) => assignment.state === "Scheduled").map((assignment) => assignment.employeeId)).size,
    workforce: workforce.length,
  };
}
