/**
 * Civic Ledger visual reminder: attendance is a date-led operational register.
 * Calendar selection should make the daily employee ledger immediate and calm.
 */

import { AlertTriangle, CalendarDays, Check, Clock3, Plus, UsersRound, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Calendar } from "@/components/ui/calendar";
import { DataTable, type DataColumn } from "@/components/DataTable";
import { SectionHeader } from "@/components/SectionHeader";
import { StatusPill } from "@/components/StatusPill";
import { attendanceEntries, employees, leaveApplications, type AttendanceEntry, type LeaveApplication } from "@/data/dashboard";
import { getDailyAttendanceLogs, hasAttendanceActivity, summarizeDailyAttendance, type AttendanceDayStatus, type DailyAttendanceLog } from "@/lib/attendance-calendar";

type AttendanceTab = "Daily Log" | "Attendance Log" | "Shift Management" | "Shift Roster" | "Leave Management" | "Shift Protocols";
const tabs: AttendanceTab[] = ["Daily Log", "Attendance Log", "Shift Management", "Shift Roster", "Leave Management", "Shift Protocols"];
const initialCalendarDate = new Date(2026, 5, 18);

const attendanceStatusClass: Record<AttendanceDayStatus, string> = {
  Present: "bg-mint text-[#50715E]",
  Remote: "bg-[#E7EFF7] text-[#50708E]",
  Late: "bg-butter text-[#806A2E]",
  "On leave": "bg-[#EEE9F8] text-[#71618C]",
  Absent: "bg-[#FCE8E4] text-persimmon",
  Weekend: "bg-fog text-ink/42",
};

function formatSelectedDate(date: Date) {
  return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function AttendanceManagement() {
  const [activeTab, setActiveTab] = useState<AttendanceTab>("Attendance Log");
  const [query, setQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>(initialCalendarDate);
  const [calendarMonth, setCalendarMonth] = useState<Date>(initialCalendarDate);
  const [leaveState, setLeaveState] = useState<Record<string, LeaveApplication["status"]>>(() => Object.fromEntries(leaveApplications.map((item) => [item.id, item.status])));
  const filteredAttendance = useMemo(() => attendanceEntries.filter((entry) => [entry.name, entry.employeeId, entry.logType].some((field) => field.toLowerCase().includes(query.toLowerCase()))), [query]);

  const dailyColumns: DataColumn<AttendanceEntry>[] = [
    { id: "name", label: "Employee", sortable: true, sortValue: (row) => row.name, render: (row) => <div><p className="font-semibold text-ink">{row.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{row.employeeId}</p></div> },
    { id: "logType", label: "Log type", sortable: true, sortValue: (row) => row.logType, render: (row) => <span className="font-mono text-[10px] text-ink/55">{row.logType}</span> },
    { id: "timestamp", label: "Timestamp", sortable: true, sortValue: (row) => row.timestamp, render: (row) => <span className="font-mono text-[10px] text-ink/48">{row.timestamp}</span> },
    { id: "duration", label: "Work duration", sortable: true, sortValue: (row) => row.workDuration, render: (row) => <span className="font-mono text-[10px] text-ink/55">{row.workDuration}</span> },
    { id: "pay", label: "Pay adjustment", align: "right", render: (row) => <span className={row.payAdjustment === "None" ? "font-mono text-[10px] text-ink/32" : "font-mono text-[10px] font-semibold text-persimmon"}>{row.payAdjustment}</span> },
  ];

  const leaveColumns: DataColumn<LeaveApplication>[] = [
    { id: "name", label: "Employee", sortable: true, sortValue: (row) => row.name, render: (row) => <div><p className="font-semibold text-ink">{row.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{row.employeeId}</p></div> },
    { id: "leaveType", label: "Leave type", sortable: true, sortValue: (row) => row.leaveType, render: (row) => <span>{row.leaveType}</span> },
    { id: "remaining", label: "Remaining", align: "right", sortable: true, sortValue: (row) => row.remaining, render: (row) => <span className="font-mono text-[10px] text-ink/55">{row.remaining} days</span> },
    { id: "status", label: "Status", render: (row) => <StatusPill status={leaveState[row.id]} /> },
    { id: "actions", label: "Action", align: "right", render: (row) => leaveState[row.id] === "Pending" ? <div className="flex justify-end gap-1.5"><button type="button" onClick={(event) => { event.stopPropagation(); setLeaveState((current) => ({ ...current, [row.id]: "Approved" })); toast.success(`${row.name}'s leave was approved.`); }} className="inline-flex items-center gap-1 rounded-lg bg-mint px-2.5 py-1.5 text-[10px] font-semibold text-[#50715E]"><Check className="h-3 w-3" /> Approve</button><button type="button" onClick={(event) => { event.stopPropagation(); setLeaveState((current) => ({ ...current, [row.id]: "Rejected" })); toast.info(`${row.name}'s leave was rejected.`); }} className="rounded-lg border border-line px-2.5 py-1.5 text-[10px] text-ink/48"><X className="h-3 w-3" /></button></div> : <span className="font-mono text-[10px] text-ink/30">Recorded</span> },
  ];

  return <section className="space-y-7"><SectionHeader eyebrow="Attendance log / management" title="Presence & leave" description="Move between date-led attendance records, daily logs, shift controls, roster planning, leave approvals, and protocol templates." action={<button type="button" onClick={() => toast.info("New attendance event form is ready for API wiring.")} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]"><Plus className="h-3.5 w-3.5" /> New record</button>} />
    <div className="-mx-1 flex gap-1 overflow-x-auto pb-1">{tabs.map((tab) => <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`whitespace-nowrap rounded-xl px-3 py-2 text-[10px] font-semibold transition ${activeTab === tab ? "bg-ink text-white" : "text-ink/45 hover:bg-white hover:text-ink"}`}>{tab}</button>)}</div>
    {activeTab === "Attendance Log" ? <AttendanceCalendarLog selectedDate={selectedDate} calendarMonth={calendarMonth} onDateSelect={setSelectedDate} onMonthChange={setCalendarMonth} /> : activeTab === "Daily Log" ? <DailyLogPanel query={query} onQueryChange={setQuery} rows={filteredAttendance} columns={dailyColumns} /> : activeTab === "Leave Management" ? <div className="space-y-4"><div><h2 className="font-display text-[17px] font-semibold tracking-[-0.045em]">Leave applications dashboard</h2><p className="mt-1 text-[11px] text-ink/42">Review remaining allowance, leave type, schedule, and approval state.</p></div><DataTable rows={leaveApplications} columns={leaveColumns} getRowId={(row) => row.id} pageSize={5} emptyLabel="No leave applications are waiting." /></div> : <OperationalPlaceholder tab={activeTab} />}
  </section>;
}

function DailyLogPanel({ query, onQueryChange, rows, columns }: { query: string; onQueryChange: (value: string) => void; rows: AttendanceEntry[]; columns: DataColumn<AttendanceEntry>[] }) {
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><MetricCard icon={<Clock3 className="h-4 w-4 text-persimmon" />} label="Present today" value="218" /><MetricCard icon={<CalendarDays className="h-4 w-4 text-[#50715E]" />} label="Open leave requests" value="03" /><MetricCard icon={<UsersRound className="h-4 w-4 text-[#50708E]" />} label="Attendance rate" value="87.9%" /></div><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display text-[17px] font-semibold tracking-[-0.045em]">Daily log</h2><p className="mt-1 text-[11px] text-ink/42">Name, ID, log type, timestamp, work duration, and pay adjustments.</p></div><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search attendance records" className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] outline-none shadow-card focus:border-ink/30 sm:w-[250px]" /></div><DataTable rows={rows} columns={columns} getRowId={(row) => row.id} pageSize={5} emptyLabel="No attendance records match this search." /></div>;
}

function AttendanceCalendarLog({ selectedDate, calendarMonth, onDateSelect, onMonthChange }: { selectedDate: Date; calendarMonth: Date; onDateSelect: (date: Date) => void; onMonthChange: (date: Date) => void }) {
  const [query, setQuery] = useState("");
  const logs = useMemo(() => getDailyAttendanceLogs(selectedDate, employees), [selectedDate]);
  const summary = useMemo(() => summarizeDailyAttendance(logs), [logs]);
  const filteredLogs = useMemo(() => logs.filter((log) => [log.name, log.employeeId, log.department, log.status].some((value) => value.toLowerCase().includes(query.toLowerCase()))), [logs, query]);
  const columns: DataColumn<DailyAttendanceLog>[] = [
    { id: "employee", label: "Employee", sortable: true, sortValue: (row) => row.name, render: (row) => <div className="flex items-center gap-2.5"><span className="grid h-7 w-7 place-items-center rounded-full bg-ink font-mono text-[9px] text-white">{row.initials}</span><div><p className="font-semibold text-ink">{row.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{row.employeeId} · {row.department}</p></div></div> },
    { id: "status", label: "Status", sortable: true, sortValue: (row) => row.status, render: (row) => <span className={`inline-flex rounded-full px-2.5 py-1 font-sans text-[10px] font-semibold ${attendanceStatusClass[row.status]}`}>{row.status}</span> },
    { id: "checkIn", label: "Clock in", sortable: true, sortValue: (row) => row.checkIn, render: (row) => <span className="font-mono text-[10px] text-ink/58">{row.checkIn}</span> },
    { id: "checkOut", label: "Clock out", sortable: true, sortValue: (row) => row.checkOut, render: (row) => <span className="font-mono text-[10px] text-ink/58">{row.checkOut}</span> },
    { id: "duration", label: "Duration", sortable: true, sortValue: (row) => row.duration, render: (row) => <span className="font-mono text-[10px] text-ink/58">{row.duration}</span> },
    { id: "note", label: "Register note", render: (row) => <span className="text-[10px] leading-relaxed text-ink/52">{row.note}</span> },
  ];
  const exceptionalDates = (date: Date) => summarizeDailyAttendance(getDailyAttendanceLogs(date, employees)).exceptions > 0;

  return <div className="space-y-5"><div className="grid gap-4 xl:grid-cols-[370px_minmax(0,1fr)]"><section className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Date navigator</p><h2 className="mt-2 font-display text-[19px] font-semibold tracking-[-0.045em] text-ink">Attendance calendar</h2></div><span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#50715E]"><span className="h-1.5 w-1.5 rounded-full bg-[#50715E]" /> Logged</span></div><Calendar mode="single" month={calendarMonth} onMonthChange={onMonthChange} selected={selectedDate} onSelect={(date) => date && onDateSelect(date)} showOutsideDays={false} weekStartsOn={1} modifiers={{ loggedDay: (date) => hasAttendanceActivity(date, employees), exceptionDay: exceptionalDates }} modifiersClassNames={{ loggedDay: "[&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:h-1 [&>button]:after:w-1 [&>button]:after:rounded-full [&>button]:after:bg-[#50715E]", exceptionDay: "[&>button]:after:bg-persimmon" }} className="mt-4 w-full rounded-xl bg-fog/65 p-3 font-sans [&_.rdp-caption_label]:font-display [&_.rdp-caption_label]:text-[13px] [&_.rdp-weekday]:font-mono [&_.rdp-weekday]:text-[9px] [&_.rdp-weekday]:uppercase [&_.rdp-weekday]:tracking-[0.1em] [&_.rdp-weekday]:text-ink/35" /><div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/42"><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#50715E]" /> Daily log</span><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-persimmon" /> Exception</span></div></section><section className="rounded-2xl bg-ink p-5 text-white shadow-card sm:p-6"><div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Selected daily register</p><h2 className="mt-3 font-display text-[28px] font-semibold tracking-[-0.055em]">{formatSelectedDate(selectedDate)}</h2><p className="mt-3 max-w-[520px] text-[12px] leading-relaxed text-white/56">Select any day in the calendar to review the per-employee register, including time entries, remote work, approved leave, and exceptions.</p></div><button type="button" onClick={() => { onDateSelect(initialCalendarDate); onMonthChange(initialCalendarDate); }} className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-white/72 transition hover:bg-white/10">Return to 18 Jun</button></div><div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4"><AttendanceStat label="Present" value={`${summary.present}`} /><AttendanceStat label="Scheduled" value={`${summary.scheduled}`} /><AttendanceStat label="Exceptions" value={`${summary.exceptions}`} accent={summary.exceptions > 0} /><AttendanceStat label="On leave" value={`${summary.onLeave}`} /></div></section></div><section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Employee attendance ledger</p><h2 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">{formatSelectedDate(selectedDate)}</h2><p className="mt-2 text-[11px] text-ink/48">{summary.present} checked in · {summary.onLeave} on approved leave · {summary.exceptions} exception{summary.exceptions === 1 ? "" : "s"} requiring review.</p></div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search today's register" className="rounded-xl border border-line bg-fog/45 px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30 sm:w-[230px]" /></div><div className="mt-5"><DataTable rows={filteredLogs} columns={columns} getRowId={(row) => row.id} pageSize={8} emptyLabel="No employees match this attendance ledger search." /></div></section></div>;
}

function AttendanceStat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) { return <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3"><p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/42">{label}</p><p className={`mt-2 font-display text-[22px] font-semibold tracking-[-0.05em] ${accent ? "text-persimmon" : "text-white"}`}>{value}</p></div>; }

function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="rounded-2xl border border-line bg-white p-5 shadow-card">{icon}<p className="mt-5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">{label}</p><p className="mt-2 font-display text-[28px] font-semibold tracking-[-0.06em]">{value}</p></div>; }

function OperationalPlaceholder({ tab }: { tab: AttendanceTab }) {
  const configs: Record<Exclude<AttendanceTab, "Daily Log" | "Attendance Log" | "Leave Management">, { title: string; description: string; items: string[] }> = { "Shift Management": { title: "Shift management", description: "Assign, remove, and relocate shifts with the operating calendar close at hand.", items: ["Assign shift", "Remove shift", "Relocation assignment"] }, "Shift Roster": { title: "Shift roster", description: "Review the Monday–Friday schedule by employee and spot coverage gaps before they become exceptions.", items: ["Mon", "Tue", "Wed", "Thu", "Fri"] }, "Shift Protocols": { title: "Shift protocol templates", description: "Create repeatable shift policy templates for teams with different hours, locations, and escalation rules.", items: ["Create protocol template", "Set grace period", "Define escalation owner"] } };
  const config = configs[tab as keyof typeof configs];
  return <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]"><div className="rounded-2xl bg-ink p-7 text-white"><div className="h-[3px] w-10 bg-persimmon" /><h2 className="mt-6 font-display text-[25px] font-semibold tracking-[-0.05em]">{config.title}</h2><p className="mt-3 max-w-[460px] text-[12px] leading-relaxed text-white/55">{config.description}</p><div className="mt-8 grid gap-2 sm:grid-cols-3">{config.items.map((item) => <button key={item} type="button" onClick={() => toast.info(`${item} is mapped for the next API integration.`)} className="rounded-xl border border-white/12 bg-white/[0.06] px-3 py-3 text-left text-[11px] text-white/78 transition hover:bg-white/10">{item}</button>)}</div></div><div className="rounded-2xl border border-line bg-white p-7 shadow-card"><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/35">Next record</p><p className="mt-6 font-display text-[24px] font-semibold tracking-[-0.05em]">A quiet control surface for the next operational decision.</p><p className="mt-3 text-[12px] leading-relaxed text-ink/48">This view is connected to the workbook subtab structure and ready to accept its backend data contract without changing the shared shell.</p></div></div>;
}
