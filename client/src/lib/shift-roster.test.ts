import { employees } from "@/data/dashboard";
import { initialShiftAssignments } from "@/lib/shift-management";
import { filterDailyShiftRoster, getDailyShiftRoster } from "@/lib/shift-roster";
import { describe, expect, it } from "vitest";

describe("shift roster data", () => {
  it("builds a selected-day roster with scheduled, leave, and open employee states", () => {
    const roster = getDailyShiftRoster(initialShiftAssignments, employees, "2026-06-18");

    expect(roster).toHaveLength(employees.length);
    expect(roster.find((row) => row.employee.id === "EMP-1033")).toMatchObject({ state: "On leave" });
    expect(roster.find((row) => row.employee.id === "EMP-1024")).toMatchObject({ state: "Scheduled", template: { code: "FLEX" } });
  });

  it("filters the selected-day roster by department and assignment state", () => {
    const roster = getDailyShiftRoster(initialShiftAssignments, employees, "2026-06-18");
    const filtered = filterDailyShiftRoster(roster, "", "Customer Success", "On leave");

    expect(filtered).toHaveLength(1);
    expect(filtered[0].employee.name).toBe("Sofia Alvarez");
  });
});
