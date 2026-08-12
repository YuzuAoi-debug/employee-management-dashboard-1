import { describe, expect, it } from "vitest";
import { isAttendanceShortcutInputTarget, resolveAttendanceShortcut } from "./attendance-shortcuts";

describe("attendance shortcuts", () => {
  it("maps navigation and calendar shortcuts only when their context is available", () => {
    expect(resolveAttendanceShortcut("3", "Daily Log")).toEqual({ type: "select-tab", index: 2 });
    expect(resolveAttendanceShortcut("ArrowRight", "Attendance Log")).toEqual({ type: "next-date" });
    expect(resolveAttendanceShortcut("g", "Attendance Log")).toEqual({ type: "reset-date" });
    expect(resolveAttendanceShortcut("ArrowRight", "Leave Management")).toBeNull();
  });

  it("preserves typing controls from global attendance shortcuts", () => {
    expect(isAttendanceShortcutInputTarget({ tagName: "INPUT", isContentEditable: false })).toBe(true);
    expect(isAttendanceShortcutInputTarget({ tagName: "TEXTAREA", isContentEditable: false })).toBe(true);
    expect(isAttendanceShortcutInputTarget({ tagName: "DIV", isContentEditable: true })).toBe(true);
    expect(isAttendanceShortcutInputTarget({ tagName: "BUTTON", isContentEditable: false })).toBe(false);
  });
});
