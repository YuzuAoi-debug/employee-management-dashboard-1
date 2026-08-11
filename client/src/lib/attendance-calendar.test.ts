import { describe, expect, it } from "vitest";
import { employees } from "@/data/dashboard";
import { getDailyAttendanceLogs, summarizeDailyAttendance, toAttendanceDateKey } from "@/lib/attendance-calendar";

describe("attendance calendar data", () => {
  it("returns one date-specific attendance row per employee and summarizes the daily exceptions", () => {
    const selectedDate = new Date(2026, 5, 18);
    const logs = getDailyAttendanceLogs(selectedDate, employees);
    const summary = summarizeDailyAttendance(logs);

    expect(toAttendanceDateKey(selectedDate)).toBe("2026-06-18");
    expect(logs).toHaveLength(employees.length);
    expect(logs.find((log) => log.employeeId === "EMP-1068")).toMatchObject({ status: "Late", checkIn: "09:16" });
    expect(logs.find((log) => log.employeeId === "EMP-1033")).toMatchObject({ status: "On leave", checkIn: "—" });
    expect(summary).toMatchObject({ present: 5, exceptions: 1, onLeave: 1, absences: 0 });
  });
});
