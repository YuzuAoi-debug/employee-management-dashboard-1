import type { Employee } from "@/data/dashboard";

export type AttendanceDayStatus = "Present" | "Remote" | "Late" | "On leave" | "Absent" | "Weekend";

export type DailyAttendanceLog = {
  id: string;
  employeeId: string;
  name: string;
  initials: string;
  department: string;
  workMode: Employee["workMode"];
  status: AttendanceDayStatus;
  checkIn: string;
  checkOut: string;
  duration: string;
  note: string;
};

export type DailyAttendanceSummary = {
  scheduled: number;
  present: number;
  exceptions: number;
  onLeave: number;
  absences: number;
};

const dayStatusOverrides: Record<string, Record<string, AttendanceDayStatus>> = {
  "2026-06-15": { "EMP-1019": "Remote", "EMP-1068": "Late" },
  "2026-06-16": { "EMP-1024": "Remote", "EMP-1007": "Late" },
  "2026-06-17": { "EMP-1068": "Absent" },
  "2026-06-18": { "EMP-1019": "Remote", "EMP-1068": "Late" },
  "2026-06-19": { "EMP-1024": "Remote", "EMP-1007": "Late" },
  "2026-06-22": { "EMP-1019": "Remote", "EMP-1042": "Late" },
  "2026-06-24": { "EMP-1068": "Absent" },
  "2026-06-25": { "EMP-1024": "Remote", "EMP-1007": "Late" },
};

export function toAttendanceDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getDailyAttendanceLogs(date: Date, employees: Employee[]): DailyAttendanceLog[] {
  const key = toAttendanceDateKey(date);
  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
  const overrides = dayStatusOverrides[key] ?? {};

  return employees.map((employee, index) => {
    const status: AttendanceDayStatus = isWeekend
      ? "Weekend"
      : employee.status === "On leave"
        ? "On leave"
        : overrides[employee.id] ?? (employee.workMode === "Remote" ? "Remote" : "Present");
    const minuteOffset = (date.getDate() * 5 + index * 7) % 31;
    const checkInHour = status === "Late" ? 9 : 8;
    const checkInMinute = status === "Late" ? 16 + (index % 3) * 4 : 12 + minuteOffset;
    const checkIn = `${String(checkInHour).padStart(2, "0")}:${String(checkInMinute).padStart(2, "0")}`;
    const workedMinutes = status === "Late" ? 442 - index * 3 : 476 + (index * 9) % 32;
    const checkOutMinutes = checkInHour * 60 + checkInMinute + workedMinutes + 44;
    const checkOut = `${String(Math.floor(checkOutMinutes / 60)).padStart(2, "0")}:${String(checkOutMinutes % 60).padStart(2, "0")}`;
    const duration = `${String(Math.floor(workedMinutes / 60)).padStart(2, "0")}h ${String(workedMinutes % 60).padStart(2, "0")}m`;

    const absent = status === "Absent" || status === "On leave" || status === "Weekend";
    const note = status === "Remote"
      ? `Remote workday · ${employee.location}`
      : status === "Late"
        ? "Late arrival flagged · manager review not required"
        : status === "On leave"
          ? "Approved leave · no time entry expected"
          : status === "Absent"
            ? "No clock-in recorded · attendance follow-up needed"
            : status === "Weekend"
              ? "Scheduled rest day"
              : `${employee.workMode} schedule recorded`;

    return {
      id: `ATT-${key}-${employee.id}`,
      employeeId: employee.id,
      name: employee.name,
      initials: employee.initials,
      department: employee.department,
      workMode: employee.workMode,
      status,
      checkIn: absent ? "—" : checkIn,
      checkOut: absent ? "—" : checkOut,
      duration: absent ? "—" : duration,
      note,
    };
  });
}

export function summarizeDailyAttendance(logs: DailyAttendanceLog[]): DailyAttendanceSummary {
  return logs.reduce<DailyAttendanceSummary>((summary, log) => {
    if (log.status !== "Weekend" && log.status !== "On leave") summary.scheduled += 1;
    if (log.status === "Present" || log.status === "Remote" || log.status === "Late") summary.present += 1;
    if (log.status === "Late" || log.status === "Absent") summary.exceptions += 1;
    if (log.status === "On leave") summary.onLeave += 1;
    if (log.status === "Absent") summary.absences += 1;
    return summary;
  }, { scheduled: 0, present: 0, exceptions: 0, onLeave: 0, absences: 0 });
}

export function hasAttendanceActivity(date: Date, employees: Employee[]) {
  const summary = summarizeDailyAttendance(getDailyAttendanceLogs(date, employees));
  return summary.present > 0 || summary.onLeave > 0;
}
