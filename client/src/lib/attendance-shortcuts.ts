export type AttendanceShortcutAction =
  | { type: "select-tab"; index: number }
  | { type: "open-shortcuts" }
  | { type: "new-record" }
  | { type: "previous-date" }
  | { type: "next-date" }
  | { type: "reset-date" };

export function resolveAttendanceShortcut(key: string, activeTab: string): AttendanceShortcutAction | null {
  if (/^[1-6]$/.test(key)) return { type: "select-tab", index: Number(key) - 1 };
  if (key === "?") return { type: "open-shortcuts" };
  if (key.toLowerCase() === "n") return { type: "new-record" };
  if (activeTab !== "Attendance Log") return null;
  if (key === "ArrowLeft") return { type: "previous-date" };
  if (key === "ArrowRight") return { type: "next-date" };
  if (key.toLowerCase() === "g") return { type: "reset-date" };
  return null;
}

export function isAttendanceShortcutInputTarget(target: Pick<HTMLElement, "tagName" | "isContentEditable"> | null) {
  if (!target) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}
