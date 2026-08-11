import { describe, expect, it } from "vitest";
import { getAssignment, getShiftCoverage, initialShiftAssignments, upsertShiftAssignment } from "@/lib/shift-management";

describe("shift management data", () => {
  it("reassigns an existing employee-day shift without creating a duplicate assignment", () => {
    const updated = upsertShiftAssignment(initialShiftAssignments, {
      employeeId: "EMP-1068",
      date: "2026-06-18",
      shiftId: "shift-core",
      state: "Scheduled",
    });

    expect(updated).toHaveLength(initialShiftAssignments.length);
    expect(getAssignment(updated, "EMP-1068", "2026-06-18")).toMatchObject({ shiftId: "shift-core", state: "Scheduled" });
  });

  it("identifies coverage gaps from the active weekly assignment plan", () => {
    const thursdayCoverage = getShiftCoverage(initialShiftAssignments).filter((item) => item.date === "2026-06-18");

    expect(thursdayCoverage.some((item) => item.status === "Gap")).toBe(true);
  });
});
