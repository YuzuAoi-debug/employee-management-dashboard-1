import type { Employee } from "@/data/dashboard";
import { getAssignment, shiftTemplates, type ShiftAssignment, type ShiftAssignmentState, type ShiftTemplate } from "@/lib/shift-management";

export type DailyShiftRosterRow = {
  employee: Employee;
  assignment?: ShiftAssignment;
  state: ShiftAssignmentState;
  template?: ShiftTemplate;
};

export function getDailyShiftRoster(assignments: ShiftAssignment[], workforce: Employee[], date: string, templates = shiftTemplates): DailyShiftRosterRow[] {
  return workforce.map((employee) => {
    const assignment = getAssignment(assignments, employee.id, date);
    return {
      employee,
      assignment,
      state: assignment?.state ?? "Open",
      template: templates.find((template) => template.id === assignment?.shiftId),
    };
  });
}

export function filterDailyShiftRoster(rows: DailyShiftRosterRow[], query: string, department: string, state: ShiftAssignmentState | "All") {
  const normalizedQuery = query.trim().toLowerCase();
  return rows.filter((row) => {
    const matchesQuery = !normalizedQuery || [row.employee.name, row.employee.department, row.employee.id, row.template?.name ?? ""].some((value) => value.toLowerCase().includes(normalizedQuery));
    const matchesDepartment = department === "All" || row.employee.department === department;
    const matchesState = state === "All" || row.state === state;
    return matchesQuery && matchesDepartment && matchesState;
  });
}
