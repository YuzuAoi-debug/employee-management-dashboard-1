/**
 * Civic Ledger visual reminder: attendance is a date-led operational register.
 * Calendar selection should make the daily employee ledger immediate and calm.
 */

import { AlertTriangle, ArrowLeft, ArrowRight, ArrowRightLeft, BookOpenCheck, CalendarClock, CalendarDays, Check, Clock3, FileCheck2, Keyboard, Plus, ShieldAlert, UserRoundPlus, UsersRound, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Calendar } from "@/components/ui/calendar";
import { DataTable, type DataColumn } from "@/components/DataTable";
import { SectionHeader } from "@/components/SectionHeader";
import { StatusPill } from "@/components/StatusPill";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type AttendanceEntry, type LeaveApplication } from "@/data/dashboard";
import { summarizeDailyAttendance, type AttendanceDayStatus, type DailyAttendanceLog } from "@/lib/attendance-calendar";
import { getAssignment, getShiftAssignmentSummary, getShiftCoverage, shiftWeekdays, type ShiftAssignment, type ShiftAssignmentState, type ShiftTemplate } from "@/lib/shift-management";
import { filterDailyShiftRoster, getDailyShiftRoster, type DailyShiftRosterRow } from "@/lib/shift-roster";
import { filterLeaveApplications, summarizeLeaveApplications, type LeaveStatusFilter } from "@/lib/leave-management";
import { filterShiftProtocols, shiftProtocols, type ShiftProtocol, type ShiftProtocolStatus } from "@/lib/shift-protocols";
import { isAttendanceShortcutInputTarget, resolveAttendanceShortcut } from "@/lib/attendance-shortcuts";
import { trpc } from "@/lib/trpc";

type AttendanceTab = "Daily Log" | "Attendance Log" | "Shift Management" | "Shift Roster" | "Leave Management" | "Shift Protocols";
const tabs: AttendanceTab[] = ["Daily Log", "Attendance Log", "Shift Management", "Shift Roster", "Leave Management", "Shift Protocols"];
const initialCalendarDate = new Date(2026, 5, 18);
const initialProtocolDraft = { name: "", audience: "", cadence: "", owner: "", gracePeriod: "", escalation: "", description: "", checklist: "" };
type ProtocolDraft = typeof initialProtocolDraft;
type ProtocolCreateInput = Omit<ProtocolDraft, "checklist"> & { checklist: string[] };
type AttendanceWorkforceMember = { id: string; name: string; initials: string; department: string; workMode: string };
type LeaveRequestDraft = { employeeId: string; type: string; startDate: string; endDate: string; remaining: number; reason: string };
const initialLeaveRequestDraft: LeaveRequestDraft = { employeeId: "", type: "Annual leave", startDate: "2026-06-24", endDate: "2026-06-24", remaining: 10, reason: "" };

function getInitialAttendanceTab(): AttendanceTab {
  if (typeof window === "undefined") return "Attendance Log";
  const tab = new URLSearchParams(window.location.search).get("tab");
  if (tab === "shift-management") return "Shift Management";
  if (tab === "shift-roster") return "Shift Roster";
  if (tab === "leave-management") return "Leave Management";
  if (tab === "shift-protocols") return "Shift Protocols";
  return "Attendance Log";
}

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

function toAttendanceDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toLeaveApplication(row: { id: string; employeeId: string; employee: string; type: string; schedule: string; remaining: number; status: LeaveApplication["status"] }): LeaveApplication {
  return { id: row.id, name: row.employee, employeeId: row.employeeId, leaveType: row.type, schedule: row.schedule, remaining: row.remaining, status: row.status };
}

function toShiftProtocol(row: ShiftProtocol): ShiftProtocol {
  return row;
}

function toDailyAttendanceLog(row: { id: string; employeeId: string; employee: string; status: DailyAttendanceLog["status"]; workMode: string; checkIn: string; checkOut: string; duration: string; note: string }): DailyAttendanceLog {
  return {
    id: row.id,
    employeeId: row.employeeId,
    name: row.employee,
    initials: row.employee.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    department: "People Operations",
    status: row.status,
    workMode: row.workMode as DailyAttendanceLog["workMode"],
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    duration: row.duration,
    note: row.note,
  };
}

export function AttendanceManagement() {
  const [activeTab, setActiveTab] = useState<AttendanceTab>(getInitialAttendanceTab);
  const [query, setQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>(initialCalendarDate);
  const [calendarMonth, setCalendarMonth] = useState<Date>(initialCalendarDate);
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  const [recordDraft, setRecordDraft] = useState({ employeeId: "", status: "Present" as const, workMode: "On-site" as const, checkIn: "09:00", checkOut: "17:30", duration: "8h 30m", note: "" });
  const [leaveState, setLeaveState] = useState<Record<string, LeaveApplication["status"]>>({});
  const [shiftAssignments, setShiftAssignments] = useState<ShiftAssignment[]>([]);
  const [shiftTemplates, setShiftTemplates] = useState<ShiftTemplate[]>([]);
  const [workforce, setWorkforce] = useState<AttendanceWorkforceMember[]>([]);
  const [isLeaveRequestOpen, setIsLeaveRequestOpen] = useState(false);
  const [leaveRequestDraft, setLeaveRequestDraft] = useState<LeaveRequestDraft>(initialLeaveRequestDraft);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const utils = trpc.useUtils();
  const selectedDateKey = toAttendanceDate(selectedDate);
  const calendarMonthKey = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}`;
  const dailyLogsQuery = trpc.attendanceManagement.listDailyLogs.useQuery({ date: selectedDateKey });
  const calendarSummaryQuery = trpc.attendanceManagement.listCalendarSummary.useQuery({ month: calendarMonthKey });
  const leaveRequestsQuery = trpc.attendanceManagement.listLeaveRequests.useQuery();
  const shiftWorkspaceQuery = trpc.attendanceManagement.listShiftWorkspace.useQuery();
  const protocolsQuery = trpc.attendanceManagement.listProtocols.useQuery();
  const persistedLeaveApplications = useMemo(() => leaveRequestsQuery.data?.map(toLeaveApplication) ?? [], [leaveRequestsQuery.data]);
  const persistedEntries = useMemo(() => (dailyLogsQuery.data ?? []).map((row) => ({ id: row.id, name: row.employee, employeeId: row.employeeId, logType: row.checkIn === "—" ? "Break" : "Clock in", timestamp: `${row.checkIn} · ${row.status}`, workDuration: row.duration, payAdjustment: "None" })) as AttendanceEntry[], [dailyLogsQuery.data]);
  const filteredAttendance = useMemo(() => persistedEntries.filter((entry) => [entry.name, entry.employeeId, entry.logType].some((field) => field.toLowerCase().includes(query.toLowerCase()))), [persistedEntries, query]);
  const pendingLeaveCount = useMemo(() => persistedLeaveApplications.filter((application) => (leaveState[application.id] ?? application.status) === "Pending").length, [persistedLeaveApplications, leaveState]);
  const coverageGapCount = useMemo(() => getShiftCoverage(shiftAssignments).filter((item) => item.status === "Gap").length, [shiftAssignments]);

  useEffect(() => {
    if (leaveRequestsQuery.data) setLeaveState(Object.fromEntries(persistedLeaveApplications.map((item) => [item.id, item.status])));
  }, [leaveRequestsQuery.data, persistedLeaveApplications]);

  useEffect(() => {
    if (!shiftWorkspaceQuery.data) return;
    setShiftAssignments(shiftWorkspaceQuery.data.assignments as ShiftAssignment[]);
    setShiftTemplates(shiftWorkspaceQuery.data.templates as ShiftTemplate[]);
    const nextWorkforce = shiftWorkspaceQuery.data.employees as AttendanceWorkforceMember[];
    setWorkforce(nextWorkforce);
    if (!recordDraft.employeeId && nextWorkforce[0]) setRecordDraft((current) => ({ ...current, employeeId: nextWorkforce[0]!.id }));
    if (!leaveRequestDraft.employeeId && nextWorkforce[0]) setLeaveRequestDraft((current) => ({ ...current, employeeId: nextWorkforce[0]!.id }));
  }, [shiftWorkspaceQuery.data]);

  const decideLeaveMutation = trpc.attendanceManagement.decideLeave.useMutation({
    onSuccess: (rows) => {
      setLeaveState(Object.fromEntries(rows.map((row) => [row.id, row.status])));
      void utils.attendanceManagement.listLeaveRequests.invalidate();
      toast.success("Leave decision recorded.");
    },
    onError: (error) => toast.error(error.message),
  });
  const saveShiftMutation = trpc.attendanceManagement.saveShiftAssignment.useMutation({
    onSuccess: (workspace) => {
      setShiftAssignments(workspace.assignments as ShiftAssignment[]);
      void utils.attendanceManagement.listShiftWorkspace.invalidate();
      toast.success("Shift assignment saved.");
    },
    onError: (error) => toast.error(error.message),
  });
  const removeShiftMutation = trpc.attendanceManagement.removeShiftAssignment.useMutation({
    onSuccess: (workspace) => {
      setShiftAssignments(workspace.assignments as ShiftAssignment[]);
      void utils.attendanceManagement.listShiftWorkspace.invalidate();
      toast.info("Shift assignment cleared.");
    },
    onError: (error) => toast.error(error.message),
  });
  const updateProtocolMutation = trpc.attendanceManagement.updateProtocolStatus.useMutation({
    onSuccess: () => {
      void utils.attendanceManagement.listProtocols.invalidate();
      toast.success("Protocol status updated.");
    },
    onError: (error) => toast.error(error.message),
  });
  const createProtocolMutation = trpc.attendanceManagement.createProtocol.useMutation({
    onSuccess: () => {
      void utils.attendanceManagement.listProtocols.invalidate();
      toast.success("Draft protocol created.");
    },
    onError: (error) => toast.error(error.message),
  });
  const reviewProtocolMutation = trpc.attendanceManagement.reviewProtocol.useMutation({
    onSuccess: () => {
      void utils.attendanceManagement.listProtocols.invalidate();
      toast.success("Protocol briefing recorded as reviewed.");
    },
    onError: (error) => toast.error(error.message),
  });
  const saveDailyLogMutation = trpc.attendanceManagement.saveDailyLog.useMutation({
    onSuccess: () => {
      void utils.attendanceManagement.listDailyLogs.invalidate({ date: selectedDateKey });
      setIsRecordOpen(false);
      toast.success("Attendance record saved.");
    },
    onError: (error) => toast.error(error.message),
  });
  const createLeaveMutation = trpc.attendanceManagement.createLeave.useMutation({
    onSuccess: () => {
      void utils.attendanceManagement.listLeaveRequests.invalidate();
      setIsLeaveRequestOpen(false);
      toast.success("Leave request recorded.");
    },
    onError: (error) => toast.error(error.message),
  });

  const dailyColumns: DataColumn<AttendanceEntry>[] = [
    { id: "name", label: "Employee", sortable: true, sortValue: (row) => row.name, render: (row) => <div><p className="font-semibold text-ink">{row.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{row.employeeId}</p></div> },
    { id: "logType", label: "Log type", sortable: true, sortValue: (row) => row.logType, render: (row) => <span className="font-mono text-[10px] text-ink/55">{row.logType}</span> },
    { id: "timestamp", label: "Timestamp", sortable: true, sortValue: (row) => row.timestamp, render: (row) => <span className="font-mono text-[10px] text-ink/48">{row.timestamp}</span> },
    { id: "duration", label: "Work duration", sortable: true, sortValue: (row) => row.workDuration, render: (row) => <span className="font-mono text-[10px] text-ink/55">{row.workDuration}</span> },
    { id: "pay", label: "Pay adjustment", align: "right", render: (row) => <span className={row.payAdjustment === "None" ? "font-mono text-[10px] text-ink/32" : "font-mono text-[10px] font-semibold text-persimmon"}>{row.payAdjustment}</span> },
  ];

  const selectTab = (tab: AttendanceTab) => {
    setActiveTab(tab);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (tab === "Shift Management") url.searchParams.set("tab", "shift-management");
    else if (tab === "Shift Roster") url.searchParams.set("tab", "shift-roster");
    else if (tab === "Leave Management") url.searchParams.set("tab", "leave-management");
    else if (tab === "Shift Protocols") url.searchParams.set("tab", "shift-protocols");
    else url.searchParams.delete("tab");
    window.history.replaceState({}, "", url);
  };

  const announceNewRecord = () => setIsRecordOpen(true);
  const moveSelectedDate = (offset: number) => {
    const nextDate = new Date(selectedDate);
    nextDate.setDate(nextDate.getDate() + offset);
    setSelectedDate(nextDate);
    setCalendarMonth(nextDate);
  };
  const resetSelectedDate = () => {
    setSelectedDate(initialCalendarDate);
    setCalendarMonth(initialCalendarDate);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isAttendanceShortcutInputTarget(event.target instanceof HTMLElement ? event.target : null)) return;
      const action = resolveAttendanceShortcut(event.key, activeTab);
      if (!action) return;
      event.preventDefault();
      if (action.type === "select-tab") {
        const tab = tabs[action.index];
        if (tab) selectTab(tab);
      } else if (action.type === "open-shortcuts") setIsShortcutsOpen(true);
      else if (action.type === "new-record") announceNewRecord();
      else if (action.type === "previous-date") moveSelectedDate(-1);
      else if (action.type === "next-date") moveSelectedDate(1);
      else if (action.type === "reset-date") resetSelectedDate();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, selectedDate]);

  return <section className="space-y-5"><SectionHeader eyebrow="Attendance log / management" title="Presence & leave" description="Move between date-led attendance records, daily logs, shift controls, roster planning, leave approvals, and protocol templates." action={<div className="flex items-center gap-2"><button type="button" onClick={() => setIsShortcutsOpen(true)} aria-label="Open attendance keyboard shortcuts" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-[10px] font-semibold text-ink/60 transition hover:border-ink/20 hover:text-ink"><Keyboard className="h-3.5 w-3.5 text-persimmon" /><span className="hidden sm:inline">Shortcuts</span><kbd className="rounded border border-line bg-fog px-1.5 py-0.5 font-mono text-[9px] text-ink/45">?</kbd></button><button type="button" onClick={announceNewRecord} aria-keyshortcuts="n" className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]"><Plus className="h-3.5 w-3.5" /> New record</button></div>} />
    <div className="-mx-1 flex gap-1 overflow-x-auto pb-1">{tabs.map((tab, index) => <button key={tab} type="button" onClick={() => selectTab(tab)} title={`Shortcut: ${index + 1}`} aria-keyshortcuts={`${index + 1}`} className={`whitespace-nowrap rounded-xl px-3 py-2 text-[10px] font-semibold transition ${activeTab === tab ? "bg-ink text-white" : "text-ink/45 hover:bg-white hover:text-ink"}`}>{tab}</button>)}</div>
    <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white/80 px-3 py-2.5 shadow-card"><span className="mr-1 inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink/38"><Keyboard className="h-3 w-3 text-persimmon" /> Quick actions</span><button type="button" onClick={() => { selectTab("Attendance Log"); resetSelectedDate(); }} className="rounded-lg bg-fog px-2.5 py-1.5 text-[10px] font-semibold text-ink/65 transition hover:bg-mint hover:text-[#50715E]">Today’s register</button><button type="button" onClick={() => selectTab("Leave Management")} className="rounded-lg bg-fog px-2.5 py-1.5 text-[10px] font-semibold text-ink/65 transition hover:bg-butter hover:text-[#806A2E]">Review {pendingLeaveCount} pending leave</button><button type="button" onClick={() => selectTab("Shift Management")} className="rounded-lg bg-fog px-2.5 py-1.5 text-[10px] font-semibold text-ink/65 transition hover:bg-[#FCE8E4] hover:text-persimmon">Resolve {coverageGapCount} coverage gap{coverageGapCount === 1 ? "" : "s"}</button><button type="button" onClick={() => setIsShortcutsOpen(true)} className="ml-auto rounded-lg px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/42 transition hover:bg-fog hover:text-ink">All shortcuts <span className="ml-1 text-persimmon">?</span></button></section>
    {activeTab === "Attendance Log" ? <AttendanceCalendarLog selectedDate={selectedDate} calendarMonth={calendarMonth} onDateSelect={setSelectedDate} onMonthChange={setCalendarMonth} persistedLogs={dailyLogsQuery.data?.map(toDailyAttendanceLog) ?? []} calendarSummary={calendarSummaryQuery.data ?? []} /> : activeTab === "Daily Log" ? <DailyLogPanel query={query} onQueryChange={setQuery} rows={filteredAttendance} columns={dailyColumns} /> : activeTab === "Shift Management" ? <ShiftManagementPanel assignments={shiftAssignments} employees={workforce} shiftTemplates={shiftTemplates} onSaveAssignment={(draft) => saveShiftMutation.mutate({ ...draft, note: draft.note || undefined })} onRemoveAssignment={(employeeId, date) => removeShiftMutation.mutate({ employeeId, date })} /> : activeTab === "Shift Roster" ? <ShiftRosterPanel assignments={shiftAssignments} employees={workforce} shiftTemplates={shiftTemplates} onOpenShiftManagement={() => selectTab("Shift Management")} /> : activeTab === "Leave Management" ? <PersistedLeaveManagementPanel applications={persistedLeaveApplications} leaveState={leaveState} employees={workforce} onDecide={(requestId, status) => decideLeaveMutation.mutate({ requestId, status })} /> : <ShiftProtocolsPanel protocols={protocolsQuery.data?.map(toShiftProtocol) ?? []} isLoading={protocolsQuery.isLoading} errorMessage={protocolsQuery.error?.message} isUpdating={updateProtocolMutation.isPending} isReviewing={reviewProtocolMutation.isPending} onRetry={() => void protocolsQuery.refetch()} onCreate={(input: ProtocolCreateInput) => createProtocolMutation.mutateAsync(input)} onUpdateStatus={(protocolId, status) => updateProtocolMutation.mutate({ protocolId, status })} onReview={(protocolId) => reviewProtocolMutation.mutate({ protocolId })} onOpenShiftManagement={() => selectTab("Shift Management")} />}
    <Dialog open={isRecordOpen} onOpenChange={setIsRecordOpen}><DialogContent className="border-line bg-fog p-0 sm:max-w-[560px]"><form onSubmit={(event) => { event.preventDefault(); saveDailyLogMutation.mutate({ ...recordDraft, date: selectedDateKey, checkIn: recordDraft.checkIn || undefined, checkOut: recordDraft.checkOut || undefined, duration: recordDraft.duration || undefined, note: recordDraft.note.trim() || undefined }); }}><DialogHeader className="border-b border-line px-6 py-5"><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Attendance register</p><DialogTitle className="font-display text-[24px] tracking-[-0.05em] text-ink">Record daily attendance</DialogTitle><DialogDescription className="text-[11px] leading-relaxed text-ink/52">This entry is saved to the selected date: {formatSelectedDate(selectedDate)}.</DialogDescription></DialogHeader><div className="grid gap-4 px-6 py-5 sm:grid-cols-2"><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Employee</span><select value={recordDraft.employeeId} onChange={(event) => setRecordDraft((current) => ({ ...current, employeeId: event.target.value }))} className={shiftSelectClass}>{workforce.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.department}</option>)}</select></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Status</span><select value={recordDraft.status} onChange={(event) => setRecordDraft((current) => ({ ...current, status: event.target.value as typeof current.status }))} className={shiftSelectClass}><option value="Present">Present</option><option value="Remote">Remote</option><option value="Late">Late</option><option value="On leave">On leave</option><option value="Absent">Absent</option></select></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Work mode</span><select value={recordDraft.workMode} onChange={(event) => setRecordDraft((current) => ({ ...current, workMode: event.target.value as typeof current.workMode }))} className={shiftSelectClass}><option value="On-site">On-site</option><option value="Hybrid">Hybrid</option><option value="Remote">Remote</option></select></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Clock in</span><input value={recordDraft.checkIn} onChange={(event) => setRecordDraft((current) => ({ ...current, checkIn: event.target.value }))} className={shiftSelectClass} /></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Clock out</span><input value={recordDraft.checkOut} onChange={(event) => setRecordDraft((current) => ({ ...current, checkOut: event.target.value }))} className={shiftSelectClass} /></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Duration</span><input value={recordDraft.duration} onChange={(event) => setRecordDraft((current) => ({ ...current, duration: event.target.value }))} className={shiftSelectClass} /></label><label className="sm:col-span-2"><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Register note <span className="normal-case tracking-normal text-ink/30">(optional)</span></span><textarea value={recordDraft.note} onChange={(event) => setRecordDraft((current) => ({ ...current, note: event.target.value }))} rows={3} placeholder="Add a concise attendance note" className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30" /></label></div><DialogFooter className="border-t border-line px-6 py-4"><button type="button" onClick={() => setIsRecordOpen(false)} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[11px] font-semibold text-ink/55">Cancel</button><button type="submit" disabled={saveDailyLogMutation.isPending || !recordDraft.employeeId} className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50] disabled:opacity-55"><Check className="h-3.5 w-3.5" /> {saveDailyLogMutation.isPending ? "Saving…" : "Save record"}</button></DialogFooter></form></DialogContent></Dialog>
    <Dialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen}><DialogContent className="border-line bg-fog p-0 sm:max-w-[520px]"><DialogHeader className="border-b border-line px-6 py-5"><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Faster attendance operations</p><DialogTitle className="font-display text-[24px] tracking-[-0.05em] text-ink">Keyboard shortcuts</DialogTitle><DialogDescription className="text-[11px] leading-relaxed text-ink/52">Shortcuts work outside text fields, selects, and text areas so ordinary data entry is never interrupted.</DialogDescription></DialogHeader><div className="space-y-2 px-6 py-5"><ShortcutRow keys="1–6" label="Move between attendance subtabs" /><ShortcutRow keys="N" label="Start a new attendance record" /><ShortcutRow keys="?" label="Open this shortcut guide" /><ShortcutRow keys="← / →" label="Previous or next date in Attendance Log" detail="Attendance Log only" /><ShortcutRow keys="G" label="Return to the default daily register" detail="Attendance Log only" /></div><DialogFooter className="border-t border-line px-6 py-4"><button type="button" onClick={() => setIsShortcutsOpen(false)} className="rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]">Done</button></DialogFooter></DialogContent></Dialog>
  </section>;
}

function ShortcutRow({ keys, label, detail }: { keys: string; label: string; detail?: string }) { return <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white px-3 py-3"><div><p className="text-[11px] font-semibold text-ink">{label}</p>{detail ? <p className="mt-1 text-[10px] text-ink/42">{detail}</p> : null}</div><kbd className="shrink-0 rounded-lg border border-line bg-fog px-2.5 py-1.5 font-mono text-[10px] font-semibold text-ink/60">{keys}</kbd></div>; }

function DailyLogPanel({ query, onQueryChange, rows, columns }: { query: string; onQueryChange: (value: string) => void; rows: AttendanceEntry[]; columns: DataColumn<AttendanceEntry>[] }) {
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><MetricCard icon={<Clock3 className="h-4 w-4 text-persimmon" />} label="Present today" value="218" /><MetricCard icon={<CalendarDays className="h-4 w-4 text-[#50715E]" />} label="Open leave requests" value="03" /><MetricCard icon={<UsersRound className="h-4 w-4 text-[#50708E]" />} label="Attendance rate" value="87.9%" /></div><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display text-[17px] font-semibold tracking-[-0.045em]">Daily log</h2><p className="mt-1 text-[11px] text-ink/42">Name, ID, log type, timestamp, work duration, and pay adjustments.</p></div><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search attendance records" className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] outline-none shadow-card focus:border-ink/30 sm:w-[250px]" /></div><DataTable rows={rows} columns={columns} getRowId={(row) => row.id} pageSize={5} emptyLabel="No attendance records match this search." /></div>;
}

function AttendanceCalendarLog({ selectedDate, calendarMonth, onDateSelect, onMonthChange, persistedLogs, calendarSummary }: { selectedDate: Date; calendarMonth: Date; onDateSelect: (date: Date) => void; onMonthChange: (date: Date) => void; persistedLogs: DailyAttendanceLog[]; calendarSummary: Array<{ date: string; logged: number; exceptions: number }> }) {
  const [query, setQuery] = useState("");
  const logs = persistedLogs;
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
  const calendarDays = useMemo(() => new Map(calendarSummary.map((entry) => [entry.date, entry])), [calendarSummary]);
  const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const exceptionalDates = (date: Date) => (calendarDays.get(dateKey(date))?.exceptions ?? 0) > 0;

  return <div className="space-y-5"><div className="grid gap-4 xl:grid-cols-[370px_minmax(0,1fr)]"><section className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Date navigator</p><h2 className="mt-2 font-display text-[19px] font-semibold tracking-[-0.045em] text-ink">Attendance calendar</h2></div><span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#50715E]"><span className="h-1.5 w-1.5 rounded-full bg-[#50715E]" /> Logged</span></div><Calendar mode="single" month={calendarMonth} onMonthChange={onMonthChange} selected={selectedDate} onSelect={(date) => date && onDateSelect(date)} showOutsideDays={false} weekStartsOn={1} modifiers={{ loggedDay: (date) => calendarDays.has(dateKey(date)), exceptionDay: exceptionalDates }} modifiersClassNames={{ loggedDay: "[&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:h-1 [&>button]:after:w-1 [&>button]:after:rounded-full [&>button]:after:bg-[#50715E]", exceptionDay: "[&>button]:after:bg-persimmon" }} className="mt-4 w-full rounded-xl bg-fog/65 p-3 font-sans [&_.rdp-caption_label]:font-display [&_.rdp-caption_label]:text-[13px] [&_.rdp-weekday]:font-mono [&_.rdp-weekday]:text-[9px] [&_.rdp-weekday]:uppercase [&_.rdp-weekday]:tracking-[0.1em] [&_.rdp-weekday]:text-ink/35" /><div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/42"><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#50715E]" /> Daily log</span><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-persimmon" /> Exception</span></div></section><section className="rounded-2xl bg-ink p-5 text-white shadow-card sm:p-6"><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Selected daily register</p><h2 className="mt-3 font-display text-[28px] font-semibold tracking-[-0.055em]">{formatSelectedDate(selectedDate)}</h2><div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4"><AttendanceStat label="Present" value={`${summary.present}`} /><AttendanceStat label="Scheduled" value={`${summary.scheduled}`} /><AttendanceStat label="Exceptions" value={`${summary.exceptions}`} accent={summary.exceptions > 0} /><AttendanceStat label="On leave" value={`${summary.onLeave}`} /></div></section></div><section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Employee attendance ledger</p><h2 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">{formatSelectedDate(selectedDate)}</h2></div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search today's register" className="rounded-xl border border-line bg-fog/45 px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30 sm:w-[230px]" /></div><div className="mt-5"><DataTable rows={filteredLogs} columns={columns} getRowId={(row) => row.id} pageSize={8} emptyLabel="No persisted attendance records are available for this date." /></div></section></div>;
}

function AttendanceStat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) { return <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3"><p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/42">{label}</p><p className={`mt-2 font-display text-[22px] font-semibold tracking-[-0.05em] ${accent ? "text-persimmon" : "text-white"}`}>{value}</p></div>; }

function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="rounded-2xl border border-line bg-white p-5 shadow-card">{icon}<p className="mt-5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">{label}</p><p className="mt-2 font-display text-[28px] font-semibold tracking-[-0.06em]">{value}</p></div>; }

type ShiftAssignmentDraft = {
  employeeId: string;
  date: string;
  shiftId: string;
  state: ShiftAssignmentState;
  note: string;
};

const shiftToneClasses: Record<ShiftTemplate["tone"], string> = {
  ink: "border-ink/10 bg-ink text-white hover:bg-[#263B50]",
  mint: "border-[#C6DFC5] bg-mint text-[#50715E] hover:bg-[#CDE3CA]",
  butter: "border-[#E1CF9B] bg-butter text-[#806A2E] hover:bg-[#EBDDAF]",
  coral: "border-persimmon/20 bg-[#FCE8E4] text-persimmon hover:bg-[#F9DDD8]",
};

const shiftSelectClass = "mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] text-ink outline-none transition focus:border-ink/30";

function ShiftManagementPanel({ assignments, employees, shiftTemplates, onSaveAssignment, onRemoveAssignment }: { assignments: ShiftAssignment[]; employees: AttendanceWorkforceMember[]; shiftTemplates: ShiftTemplate[]; onSaveAssignment: (draft: ShiftAssignmentDraft) => void; onRemoveAssignment: (employeeId: string, date: string) => void }) {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [draft, setDraft] = useState<ShiftAssignmentDraft>({ employeeId: "", date: "2026-06-18", shiftId: "", state: "Scheduled", note: "" });
  const summary = useMemo(() => getShiftAssignmentSummary(assignments, employees, shiftTemplates), [assignments, employees, shiftTemplates]);
  const coverage = useMemo(() => getShiftCoverage(assignments, shiftTemplates), [assignments, shiftTemplates]);
  const gaps = coverage.filter((item) => item.status === "Gap");
  const watchList = coverage.filter((item) => item.status === "Watch");

  const openEditor = (employeeId = employees[0]?.id ?? "", date = "2026-06-18", templateId?: string) => {
    const assignment = getAssignment(assignments, employeeId, date);
    setDraft({ employeeId, date, shiftId: templateId ?? assignment?.shiftId ?? shiftTemplates[0]?.id ?? "", state: assignment?.state ?? "Scheduled", note: assignment?.note ?? "" });
    setIsEditorOpen(true);
  };

  const saveAssignment = () => {
    const employee = employees.find((item) => item.id === draft.employeeId);
    const shift = shiftTemplates.find((item) => item.id === draft.shiftId);
    onSaveAssignment({ ...draft, note: draft.note.trim() });
    setIsEditorOpen(false);
    toast.success(`${employee?.name ?? "Employee"} is ${draft.state === "On leave" ? "marked on leave" : `scheduled for ${shift?.name ?? "the selected shift"}`}.`);
  };

  const removeAssignment = () => {
    const employee = employees.find((item) => item.id === draft.employeeId);
    onRemoveAssignment(draft.employeeId, draft.date);
    setIsEditorOpen(false);
    toast.info(`${employee?.name ?? "Employee"}'s shift was cleared.`);
  };

  return <div className="space-y-5"><section className="rounded-2xl bg-ink p-5 text-white shadow-card sm:p-6"><div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Week of 15–19 June 2026</p><h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-0.055em]">Shift management</h2><p className="mt-3 max-w-[560px] text-[12px] leading-relaxed text-white/56">Assign staff, rebalance coverage, and resolve schedule gaps from one weekly operating register. Select any roster cell to make a focused adjustment.</p></div><button type="button" onClick={() => openEditor()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D]"><UserRoundPlus className="h-3.5 w-3.5" /> Assign shift</button></div><div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4"><AttendanceStat label="Scheduled slots" value={`${summary.scheduled}`} /><AttendanceStat label="Staffed people" value={`${summary.staffedPeople}/${summary.workforce}`} /><AttendanceStat label="Coverage gaps" value={`${summary.gaps}`} accent={summary.gaps > 0} /><AttendanceStat label="On leave" value={`${summary.onLeave}`} /></div></section>
    <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/45 sm:hidden"><ArrowRightLeft className="h-3 w-3 text-persimmon" /> Swipe the roster to view Tue–Fri</p>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"><section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="flex flex-col gap-4 border-b border-line px-5 py-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Weekly operating register</p><h3 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em]">Team shift plan</h3><p className="mt-2 text-[11px] text-ink/48">Click a shift tag to reassign it, mark leave, or add an operating note.</p></div><div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.11em] text-ink/42"><CalendarClock className="h-3.5 w-3.5 text-persimmon" /> Mon 15 Jun — Fri 19 Jun</div></div><div className="overflow-x-auto"><table className="min-w-[790px] w-full border-collapse"><thead><tr className="border-b border-line bg-fog/50"><th className="w-[220px] px-5 py-3 text-left font-mono text-[9px] font-normal uppercase tracking-[0.13em] text-ink/40">Employee</th>{shiftWeekdays.map((day) => <th key={day.date} className="px-3 py-3 text-left"><p className="font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-ink/38">{day.day}</p><p className="mt-1 font-display text-[13px] font-semibold text-ink">{day.label}</p></th>)}</tr></thead><tbody>{employees.map((employee) => <tr key={employee.id} className="border-b border-line last:border-0"><td className="px-5 py-4"><div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-full bg-ink font-mono text-[9px] text-white">{employee.initials}</span><div><p className="text-[11px] font-semibold text-ink">{employee.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{employee.department} · {employee.workMode}</p></div></div></td>{shiftWeekdays.map((day) => <ShiftRosterCell key={day.date} assignment={getAssignment(assignments, employee.id, day.date)} onClick={() => openEditor(employee.id, day.date)} />)}</tr>)}</tbody></table></div></section>
      <aside className="space-y-4"><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-start justify-between gap-3"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Coverage monitor</p><h3 className="mt-2 font-display text-[19px] font-semibold tracking-[-0.05em]">Open staffing work</h3></div><span className={`grid h-9 w-9 place-items-center rounded-xl ${gaps.length > 0 ? "bg-[#FCE8E4] text-persimmon" : "bg-mint text-[#50715E]"}`}>{gaps.length > 0 ? <ShieldAlert className="h-4 w-4" /> : <Check className="h-4 w-4" />}</span></div>{gaps.length > 0 ? <div className="mt-4 space-y-2">{gaps.slice(0, 4).map((gap) => { const day = shiftWeekdays.find((item) => item.date === gap.date); const shift = shiftTemplates.find((item) => item.id === gap.shiftId); return <button key={`${gap.date}-${gap.shiftId}`} type="button" onClick={() => openEditor(employees[0]?.id ?? "", gap.date)} className="w-full rounded-xl border border-[#F3D4CF] bg-[#FDF4F1] p-3 text-left transition hover:bg-[#FCE8E4]"><div className="flex items-center justify-between gap-3"><span className="font-mono text-[9px] uppercase tracking-[0.1em] text-persimmon">{day?.day} · {day?.label}</span><span className="font-mono text-[9px] text-persimmon">{gap.assigned}/{gap.required}</span></div><p className="mt-1.5 text-[11px] font-semibold text-ink">{shift?.name}</p><p className="mt-1 text-[10px] text-ink/48">Assign or reassign cover</p></button>; })}</div> : <p className="mt-4 rounded-xl bg-mint/55 p-3 text-[11px] leading-relaxed text-[#50715E]">Every active template meets its minimum coverage for this planning week.</p>}</section><section className="rounded-2xl border border-line bg-fog/60 p-5"><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Coverage watch</p><div className="mt-4 space-y-3">{watchList.slice(0, 3).map((item) => { const day = shiftWeekdays.find((entry) => entry.date === item.date); const shift = shiftTemplates.find((entry) => entry.id === item.shiftId); return <div key={`${item.date}-${item.shiftId}`} className="flex items-center justify-between gap-3"><div><p className="text-[11px] font-semibold text-ink">{shift?.code} · {day?.day}</p><p className="mt-1 font-mono text-[9px] text-ink/38">{shift?.timeRange}</p></div><span className="rounded-full bg-butter px-2 py-1 font-mono text-[9px] text-[#806A2E]">{item.assigned}/{item.required}</span></div>; })}</div></section><section className="rounded-2xl border border-dashed border-ink/16 bg-white p-5"><ArrowRightLeft className="h-4 w-4 text-persimmon" /><h3 className="mt-4 font-display text-[16px] font-semibold tracking-[-0.04em]">Rebalance quickly</h3><p className="mt-2 text-[11px] leading-relaxed text-ink/48">Select a roster cell, choose a new shift, and the weekly register and coverage monitor update immediately.</p></section></aside></div>
    <section className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Shift library</p><div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{shiftTemplates.map((shift) => <button key={shift.id} type="button" onClick={() => openEditor(employees[0].id, "2026-06-18", shift.id)} className={`rounded-xl border p-4 text-left transition active:scale-[0.98] ${shiftToneClasses[shift.tone]}`}><p className="font-mono text-[9px] uppercase tracking-[0.14em] opacity-65">{shift.code}</p><p className="mt-3 text-[12px] font-semibold">{shift.name}</p><p className="mt-1 text-[10px] opacity-70">{shift.timeRange} · {shift.location}</p><p className="mt-4 font-mono text-[9px] uppercase tracking-[0.1em] opacity-75">Minimum {shift.minimumStaff}</p></button>)}</div></section>
    <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}><DialogContent className="border-line bg-fog p-0 sm:max-w-[560px]"><form onSubmit={(event) => { event.preventDefault(); saveAssignment(); }}><DialogHeader className="border-b border-line px-6 py-5"><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Shift assignment editor</p><DialogTitle className="font-display text-[24px] tracking-[-0.05em] text-ink">Plan or rebalance a shift</DialogTitle><DialogDescription className="text-[11px] leading-relaxed text-ink/52">Changes update the weekly register and coverage monitor locally, ready for future scheduling API wiring.</DialogDescription></DialogHeader><div className="grid gap-4 px-6 py-5 sm:grid-cols-2"><ShiftField label="Employee"><select value={draft.employeeId} onChange={(event) => setDraft((current) => ({ ...current, employeeId: event.target.value }))} className={shiftSelectClass}>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.department}</option>)}</select></ShiftField><ShiftField label="Planning day"><select value={draft.date} onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))} className={shiftSelectClass}>{shiftWeekdays.map((day) => <option key={day.date} value={day.date}>{day.day} {day.label}</option>)}</select></ShiftField><ShiftField label="Shift template"><select value={draft.shiftId} onChange={(event) => setDraft((current) => ({ ...current, shiftId: event.target.value }))} className={shiftSelectClass}>{shiftTemplates.map((shift) => <option key={shift.id} value={shift.id}>{shift.code} · {shift.name} · {shift.timeRange}</option>)}</select></ShiftField><ShiftField label="Assignment state"><select value={draft.state} onChange={(event) => setDraft((current) => ({ ...current, state: event.target.value as ShiftAssignmentState }))} className={shiftSelectClass}><option value="Scheduled">Scheduled</option><option value="On leave">On leave</option></select></ShiftField><label className="sm:col-span-2"><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Operating note <span className="normal-case tracking-normal text-ink/30">(optional)</span></span><textarea value={draft.note} onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))} placeholder="Add a concise coverage or handover note" rows={3} className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30" /></label></div><DialogFooter className="border-t border-line px-6 py-4"><button type="button" onClick={removeAssignment} disabled={!getAssignment(assignments, draft.employeeId, draft.date)} className="mr-auto rounded-xl px-3 py-2.5 text-[11px] font-semibold text-persimmon transition hover:bg-[#FCE8E4] disabled:cursor-not-allowed disabled:opacity-35">Clear assignment</button><button type="button" onClick={() => setIsEditorOpen(false)} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[11px] font-semibold text-ink/55">Cancel</button><button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]"><Check className="h-3.5 w-3.5" /> Save assignment</button></DialogFooter></form></DialogContent></Dialog>
  </div>;
}

function ShiftField({ label, children }: { label: string; children: React.ReactNode }) { return <label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">{label}</span>{children}</label>; }

function ShiftRosterCell({ assignment, templates = [], onClick }: { assignment?: ShiftAssignment; templates?: ShiftTemplate[]; onClick: () => void }) {
  const template = templates.find((item) => item.id === assignment?.shiftId) ?? (assignment ? { id: assignment.shiftId, name: assignment.shiftId, code: assignment.shiftId, timeRange: "Scheduled", location: "", minimumStaff: 0, tone: "ink" as const } : undefined);
  if (!assignment) return <td className="px-2 py-3"><button type="button" onClick={onClick} className="w-full rounded-lg border border-dashed border-line px-2 py-3 font-mono text-[9px] uppercase tracking-[0.08em] text-ink/35 transition hover:border-ink/25 hover:bg-fog">Add</button></td>;
  if (assignment.state === "On leave") return <td className="px-2 py-3"><button type="button" onClick={onClick} className="w-full rounded-lg border border-[#DDD2EF] bg-[#F3EEF9] px-2 py-2.5 text-left transition hover:bg-[#EEE7F7]"><span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#71618C]">Leave</span><span className="mt-1 block text-[9px] text-[#71618C]/75">{assignment.note ?? "Approved"}</span></button></td>;
  if (!template) return null;
  return <td className="px-2 py-3"><button type="button" onClick={onClick} className={`w-full rounded-lg border px-2 py-2.5 text-left transition active:scale-[0.98] ${shiftToneClasses[template.tone]}`}><span className="font-mono text-[9px] uppercase tracking-[0.11em] opacity-70">{template.code}</span><span className="mt-1 block text-[10px] font-semibold">{template.timeRange}</span></button></td>;
}

const rosterStateClasses: Record<ShiftAssignmentState, string> = {
  Scheduled: "bg-mint text-[#50715E]",
  "On leave": "bg-[#F3EEF9] text-[#71618C]",
  Open: "bg-[#FCE8E4] text-persimmon",
};

function ShiftRosterPanel({ assignments, employees, shiftTemplates, onOpenShiftManagement }: { assignments: ShiftAssignment[]; employees: AttendanceWorkforceMember[]; shiftTemplates: ShiftTemplate[]; onOpenShiftManagement: () => void }) {
  const [selectedDate, setSelectedDate] = useState<string>(shiftWeekdays[3].date);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("All");
  const [state, setState] = useState<ShiftAssignmentState | "All">("All");
  const roster = useMemo(() => getDailyShiftRoster(assignments, employees as never, selectedDate, shiftTemplates), [assignments, employees, selectedDate, shiftTemplates]);
  const filteredRows = useMemo(() => filterDailyShiftRoster(roster, query, department, state), [roster, query, department, state]);
  const selectedDay = shiftWeekdays.find((day) => day.date === selectedDate) ?? shiftWeekdays[0];
  const coverage = useMemo(() => getShiftCoverage(assignments, shiftTemplates).filter((item) => item.date === selectedDate), [assignments, selectedDate, shiftTemplates]);
  const departments = useMemo(() => Array.from(new Set(employees.map((employee) => employee.department))), []);
  const scheduled = roster.filter((row) => row.state === "Scheduled").length;
  const leave = roster.filter((row) => row.state === "On leave").length;
  const open = roster.filter((row) => row.state === "Open").length;
  const columns: DataColumn<DailyShiftRosterRow>[] = [
    { id: "employee", label: "Employee", sortable: true, sortValue: (row) => row.employee.name, render: (row) => <div className="flex items-center gap-2.5"><span className="grid h-7 w-7 place-items-center rounded-full bg-ink font-mono text-[9px] text-white">{row.employee.initials}</span><div><p className="font-semibold text-ink">{row.employee.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{row.employee.id} · {row.employee.department}</p></div></div> },
    { id: "shift", label: "Assigned shift", sortable: true, sortValue: (row) => row.template?.name ?? "Unassigned", render: (row) => <div><p className="text-[11px] font-semibold text-ink">{row.template?.name ?? "Unassigned"}</p><p className="mt-1 font-mono text-[9px] text-ink/42">{row.template?.code ?? "OPEN"} · {row.template?.location ?? "Needs cover"}</p></div> },
    { id: "time", label: "Hours", sortable: true, sortValue: (row) => row.template?.timeRange ?? "", render: (row) => <span className="font-mono text-[10px] text-ink/56">{row.state === "On leave" ? "—" : row.template?.timeRange ?? "—"}</span> },
    { id: "state", label: "Roster state", sortable: true, sortValue: (row) => row.state, render: (row) => <span className={`inline-flex rounded-full px-2.5 py-1 font-sans text-[10px] font-semibold ${rosterStateClasses[row.state]}`}>{row.state}</span> },
    { id: "note", label: "Note", render: (row) => <span className="text-[10px] text-ink/50">{row.assignment?.note ?? (row.state === "Open" ? "Assign cover in Shift Management" : "—")}</span> },
  ];

  return <div className="space-y-5"><section className="rounded-2xl bg-ink p-5 text-white shadow-card sm:p-6"><div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Weekly staffing roster</p><h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-0.055em]">{selectedDay.day} {selectedDay.label} roster</h2><p className="mt-3 max-w-[560px] text-[12px] leading-relaxed text-white/56">Review the selected-day employee roster, confirm who is scheduled or on leave, and move directly into shift controls when cover needs attention.</p></div><button type="button" onClick={onOpenShiftManagement} className="inline-flex items-center justify-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D]"><ArrowRightLeft className="h-3.5 w-3.5" /> Manage shifts</button></div><div className="mt-7 grid grid-cols-3 gap-2 sm:grid-cols-4"><AttendanceStat label="Scheduled" value={`${scheduled}`} /><AttendanceStat label="On leave" value={`${leave}`} /><AttendanceStat label="Open" value={`${open}`} accent={open > 0} /><AttendanceStat label="Staffing gaps" value={`${coverage.filter((item) => item.status === "Gap").length}`} accent={coverage.some((item) => item.status === "Gap")} /></div></section>
    <section className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Choose a roster day</p><div className="mt-3 flex gap-2 overflow-x-auto pb-1">{shiftWeekdays.map((day) => <button key={day.date} type="button" onClick={() => setSelectedDate(day.date)} className={`min-w-[76px] rounded-xl border px-3 py-2.5 text-left transition ${day.date === selectedDate ? "border-ink bg-ink text-white" : "border-line bg-fog/45 text-ink hover:bg-fog"}`}><p className="font-mono text-[9px] uppercase tracking-[0.1em] opacity-60">{day.day}</p><p className="mt-1 text-[11px] font-semibold">{day.label}</p></button>)}</div></div><div className="rounded-xl bg-fog/70 p-3"><p className="font-mono text-[9px] uppercase tracking-[0.11em] text-ink/38">Roster completeness</p><p className="mt-2 font-display text-[22px] font-semibold tracking-[-0.05em] text-ink">{scheduled}/{employees.length}</p><p className="mt-1 text-[10px] text-ink/48">employees with a live shift</p></div></div></section>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Employee roster</p><h3 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">{selectedDay.day} {selectedDay.label} assignments</h3><p className="mt-2 text-[11px] text-ink/48">Filter the operational roster by employee, department, or availability state.</p></div><div className="flex flex-col gap-2 sm:flex-row"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search roster" className="rounded-xl border border-line bg-fog/45 px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30" /><select value={department} onChange={(event) => setDepartment(event.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] text-ink outline-none focus:border-ink/30"><option value="All">All departments</option>{departments.map((item) => <option key={item} value={item}>{item}</option>)}</select><select value={state} onChange={(event) => setState(event.target.value as ShiftAssignmentState | "All")} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] text-ink outline-none focus:border-ink/30"><option value="All">All states</option><option value="Scheduled">Scheduled</option><option value="On leave">On leave</option><option value="Open">Open</option></select></div></div><div className="mt-5"><DataTable rows={filteredRows} columns={columns} getRowId={(row) => row.employee.id} pageSize={8} emptyLabel="No employees match this roster filter." /></div></section>
      <aside className="space-y-4"><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Daily coverage scan</p><h3 className="mt-2 font-display text-[19px] font-semibold tracking-[-0.05em] text-ink">{selectedDay.day} staffing mix</h3><div className="mt-4 space-y-3">{coverage.map((item) => { const template = shiftTemplates.find((shift) => shift.id === item.shiftId); const tone = item.status === "Gap" ? "bg-[#FCE8E4] text-persimmon" : item.status === "Watch" ? "bg-butter text-[#806A2E]" : "bg-mint text-[#50715E]"; return <div key={item.shiftId} className="flex items-center justify-between gap-3"><div><p className="text-[11px] font-semibold text-ink">{template?.code} · {template?.name}</p><p className="mt-1 font-mono text-[9px] text-ink/38">{template?.timeRange}</p></div><span className={`rounded-full px-2 py-1 font-mono text-[9px] ${tone}`}>{item.assigned}/{item.required}</span></div>; })}</div></section><section className="rounded-2xl border border-dashed border-ink/16 bg-white p-5"><CalendarClock className="h-4 w-4 text-persimmon" /><h3 className="mt-4 font-display text-[16px] font-semibold tracking-[-0.04em] text-ink">Ready to adjust?</h3><p className="mt-2 text-[11px] leading-relaxed text-ink/48">Shift Management keeps the same weekly assignment state, so schedule adjustments are reflected when you return to this roster.</p><button type="button" onClick={onOpenShiftManagement} className="mt-4 text-[11px] font-semibold text-persimmon transition hover:text-[#D9533D]">Open Shift Management →</button></section></aside></div></div>;
}

function LegacyLeaveManagementPanel({ applications, leaveState, employees, onCreate, onDecide }: { applications: LeaveApplication[]; leaveState: Record<string, LeaveApplication["status"]>; employees: AttendanceWorkforceMember[]; onCreate: () => void; onDecide: (requestId: string, status: Extract<LeaveApplication["status"], "Approved" | "Rejected">) => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<LeaveStatusFilter>("All");
  const [leaveType, setLeaveType] = useState("All");
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [draft, setDraft] = useState<LeaveRequestDraft>(initialLeaveRequestDraft);
  const utils = trpc.useUtils();
  const createRequestMutation = trpc.attendanceManagement.createLeave.useMutation({
    onSuccess: () => {
      void utils.attendanceManagement.listLeaveRequests.invalidate();
      setIsRequestOpen(false);
      toast.success("Leave request recorded.");
    },
    onError: (error) => toast.error(error.message),
  });
  useEffect(() => {
    if (!draft.employeeId && employees[0]) setDraft((current) => ({ ...current, employeeId: employees[0]!.id }));
  }, [draft.employeeId, employees]);
  const summary = useMemo(() => summarizeLeaveApplications(applications, leaveState), [applications, leaveState]);
  const requests = useMemo(() => filterLeaveApplications(applications, leaveState, query, status, leaveType), [applications, leaveState, query, status, leaveType]);
  const leaveTypes = useMemo(() => Array.from(new Set(applications.map((application) => application.leaveType))), [applications]);
  const decide = (application: LeaveApplication, nextStatus: Extract<LeaveApplication["status"], "Approved" | "Rejected">) => {
    if ((leaveState[application.id] ?? application.status) !== "Pending") return;
    onDecide(application.id, nextStatus);
  };
  const columns: DataColumn<LeaveApplication>[] = [
    { id: "employee", label: "Employee", sortable: true, sortValue: (row) => row.name, render: (row) => <div className="flex items-center gap-2.5"><span className="grid h-7 w-7 place-items-center rounded-full bg-ink font-mono text-[9px] text-white">{row.name.split(" ").map((part) => part[0]).join("")}</span><div><p className="font-semibold text-ink">{row.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{row.employeeId} · {row.schedule}</p></div></div> },
    { id: "type", label: "Leave type", sortable: true, sortValue: (row) => row.leaveType, render: (row) => <span className="text-[11px] text-ink/68">{row.leaveType}</span> },
    { id: "balance", label: "Balance", align: "right", sortable: true, sortValue: (row) => row.remaining, render: (row) => <span className="font-mono text-[10px] text-ink/58">{row.remaining} days</span> },
    { id: "status", label: "Status", sortable: true, sortValue: (row) => leaveState[row.id] ?? row.status, render: (row) => <StatusPill status={leaveState[row.id] ?? row.status} /> },
    { id: "action", label: "Review", align: "right", render: (row) => (leaveState[row.id] ?? row.status) === "Pending" ? <div className="flex justify-end gap-1.5"><button type="button" onClick={() => decide(row, "Approved")} className="inline-flex items-center gap-1 rounded-lg bg-mint px-2.5 py-1.5 text-[10px] font-semibold text-[#50715E] transition hover:bg-[#C9DFC3]"><Check className="h-3 w-3" /> Approve</button><button type="button" onClick={() => decide(row, "Rejected")} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink/48 transition hover:border-persimmon/30 hover:text-persimmon" aria-label={`Reject ${row.name}'s leave request`}><X className="h-3 w-3" /></button></div> : <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink/32">Recorded</span> },
  ];

  return <div className="space-y-5"><section className="rounded-2xl bg-ink p-5 text-white shadow-card sm:p-6"><div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Leave desk</p><h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-0.055em]">Balance, plan, decide.</h2><p className="mt-3 max-w-[540px] text-[12px] leading-relaxed text-white/56">Review planned absences with the remaining allowance and operating schedule visible before recording a decision.</p></div><button type="button" onClick={onCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D]"><Plus className="h-3.5 w-3.5" /> Record request</button></div><div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4"><AttendanceStat label="Pending" value={`${summary.pending}`} accent={summary.pending > 0} /><AttendanceStat label="Approved" value={`${summary.approved}`} /><AttendanceStat label="Declined" value={`${summary.rejected}`} /><AttendanceStat label="Visible balance" value={`${summary.balanceTotal}d`} /></div></section>
    <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Request register</p><h3 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">Leave applications</h3><p className="mt-2 text-[11px] text-ink/48">Filter current requests, record a local review decision, and keep balances in view.</p></div><div className="flex flex-col gap-2 sm:flex-row"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search leave requests" className="rounded-xl border border-line bg-fog/45 px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30" /><select value={status} onChange={(event) => setStatus(event.target.value as LeaveStatusFilter)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] text-ink outline-none focus:border-ink/30"><option value="All">All states</option><option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option></select><select value={leaveType} onChange={(event) => setLeaveType(event.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] text-ink outline-none focus:border-ink/30"><option value="All">All leave types</option>{leaveTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></div></div><div className="mt-5"><DataTable rows={requests} columns={columns} getRowId={(row) => row.id} pageSize={6} emptyLabel="No leave applications match these filters." /></div></section></div>;
}

function ShiftProtocolsPanel({ protocols, isLoading, errorMessage, isUpdating, isReviewing, onRetry, onCreate, onUpdateStatus, onReview, onOpenShiftManagement }: { protocols: ShiftProtocol[]; isLoading: boolean; errorMessage?: string; isUpdating: boolean; isReviewing: boolean; onRetry: () => void; onCreate: (input: ProtocolCreateInput) => Promise<ShiftProtocol>; onUpdateStatus: (protocolId: string, status: ShiftProtocolStatus) => void; onReview: (protocolId: string) => void; onOpenShiftManagement: () => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ShiftProtocolStatus | "All">("All");
  const [selectedId, setSelectedId] = useState<string | undefined>(protocols[0]?.id);
  const [isAuthoringOpen, setIsAuthoringOpen] = useState(false);
  const [draft, setDraft] = useState<ProtocolDraft>(initialProtocolDraft);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const filteredProtocols = useMemo(() => filterShiftProtocols(protocols, query, status), [protocols, query, status]);
  const selected = protocols.find((protocol) => protocol.id === selectedId) ?? protocols[0];
  const reviewedProtocolCount = protocols.filter((protocol) => protocol.reviewCount > 0).length;
  useEffect(() => {
    if (!protocols.some((protocol) => protocol.id === selectedId)) setSelectedId(protocols[0]?.id);
  }, [protocols, selectedId]);
  const toggleStatus = (protocol: ShiftProtocol) => {
    const nextStatus: ShiftProtocolStatus = protocol.status === "Active" ? "Draft" : "Active";
    onUpdateStatus(protocol.id, nextStatus);
  };
  const markReviewed = (protocol: ShiftProtocol) => {
    onReview(protocol.id);
  };
  const submitProtocol = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const protocol = await onCreate({ ...draft, checklist: draft.checklist.split("\n").map((item) => item.trim()).filter(Boolean) });
      setSelectedId(protocol.id);
      setStatus("All");
      setDraft(initialProtocolDraft);
      setIsAuthoringOpen(false);
    } catch {
      // The shared mutation handler presents a clear persisted-workflow failure toast.
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <ProtocolWorkspaceState title="Loading protocol library" description="Retrieving the persisted operational templates and their review ledgers." />;
  if (errorMessage) return <ProtocolWorkspaceState title="Protocol library unavailable" description={errorMessage} action={<button type="button" onClick={onRetry} className="rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]">Try again</button>} />;
  if (!selected) return <ProtocolWorkspaceState title="No protocol templates yet" description="The persisted library is empty. Refresh the workspace or ask an administrator to author the first operating protocol." action={<button type="button" onClick={onRetry} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[11px] font-semibold text-ink/65 transition hover:border-ink/25 hover:text-ink">Refresh library</button>} />;

  return <><div className="space-y-5"><section className="rounded-2xl bg-ink p-5 text-white shadow-card sm:p-6"><div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Shift protocol library</p><h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-0.055em]">One operating rhythm.</h2><p className="mt-3 max-w-[560px] text-[12px] leading-relaxed text-white/56">Keep each shift’s coverage, grace period, and escalation path concise enough to run consistently across teams.</p></div><button type="button" onClick={() => setIsAuthoringOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D]"><Plus className="h-3.5 w-3.5" /> New protocol</button></div><div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4"><AttendanceStat label="Active" value={`${protocols.filter((protocol) => protocol.status === "Active").length}`} /><AttendanceStat label="Drafts" value={`${protocols.filter((protocol) => protocol.status === "Draft").length}`} accent={protocols.some((protocol) => protocol.status === "Draft")} /><AttendanceStat label="Reviewed" value={`${reviewedProtocolCount}`} /><AttendanceStat label="Templates" value={`${protocols.length}`} /></div></section>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_355px]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Operational templates</p><h3 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">Protocol register</h3><p className="mt-2 text-[11px] text-ink/48">Search policy coverage by code, owner, or team. Select a protocol to review its runbook.</p></div><div className="flex flex-col gap-2 sm:flex-row"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search protocols" className="rounded-xl border border-line bg-fog/45 px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30" /><select value={status} onChange={(event) => setStatus(event.target.value as ShiftProtocolStatus | "All")} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] text-ink outline-none focus:border-ink/30"><option value="All">All states</option><option value="Active">Active</option><option value="Draft">Draft</option></select></div></div><div className="mt-5 grid gap-3">{filteredProtocols.map((protocol) => <button key={protocol.id} type="button" onClick={() => setSelectedId(protocol.id)} className={`w-full rounded-xl border p-4 text-left transition ${selected.id === protocol.id ? "border-ink bg-fog/70 shadow-card" : "border-line bg-white hover:border-ink/25 hover:bg-fog/40"}`}><div className="flex items-start justify-between gap-3"><div><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-persimmon">{protocol.code}</span><h4 className="mt-2 text-[13px] font-semibold text-ink">{protocol.name}</h4><p className="mt-1 text-[10px] text-ink/48">{protocol.audience} · {protocol.cadence}</p></div><span className={`rounded-full px-2.5 py-1 font-mono text-[9px] ${protocol.status === "Active" ? "bg-mint text-[#50715E]" : "bg-butter text-[#806A2E]"}`}>{protocol.status}</span></div></button>)}</div>{filteredProtocols.length === 0 ? <div className="mt-5 rounded-xl border border-dashed border-line p-6 text-center text-[11px] text-ink/45">No protocol matches this search.</div> : null}</section>
      <aside className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Selected protocol</p><h3 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">{selected.code} · {selected.name}</h3></div><BookOpenCheck className="h-5 w-5 text-persimmon" /></div><p className="mt-3 text-[11px] leading-relaxed text-ink/52">{selected.description}</p><dl className="mt-5 space-y-3 border-y border-line py-4"><ProtocolDetail label="Owner" value={selected.owner} /><ProtocolDetail label="Grace period" value={selected.gracePeriod} /><ProtocolDetail label="Escalation" value={selected.escalation} /><ProtocolDetail label="Review ledger" value={selected.reviewCount ? `${selected.reviewCount} recorded review${selected.reviewCount === 1 ? "" : "s"}${selected.lastReviewedAt ? ` · latest ${selected.lastReviewedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}` : "No recorded reviews yet"} /></dl><div className="mt-5"><p className="font-mono text-[9px] uppercase tracking-[0.13em] text-ink/38">Runbook checklist</p><ol className="mt-3 space-y-2">{selected.checklist.map((item, index) => <li key={item} className="flex gap-2.5 text-[11px] leading-relaxed text-ink/62"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-fog font-mono text-[9px] text-ink/48">{index + 1}</span>{item}</li>)}</ol></div><div className="mt-6 grid gap-2"><button type="button" disabled={isReviewing} onClick={() => markReviewed(selected)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-3 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50] disabled:cursor-wait disabled:opacity-55"><FileCheck2 className="h-3.5 w-3.5" /> {isReviewing ? "Recording review…" : selected.reviewCount ? "Record another review" : "Mark briefing reviewed"}</button><button type="button" disabled={isUpdating} onClick={() => toggleStatus(selected)} className="rounded-xl border border-line px-3 py-2.5 text-[11px] font-semibold text-ink/62 transition hover:border-ink/25 hover:text-ink disabled:cursor-wait disabled:opacity-55">{isUpdating ? "Updating status…" : selected.status === "Active" ? "Move to draft" : "Activate protocol"}</button><button type="button" onClick={onOpenShiftManagement} className="text-[11px] font-semibold text-persimmon transition hover:text-[#D9533D]">Open Shift Management →</button></div></aside></div></div>
    <Dialog open={isAuthoringOpen} onOpenChange={setIsAuthoringOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-line bg-fog p-0 sm:max-w-[700px]">
        <form onSubmit={submitProtocol}>
          <DialogHeader className="border-b border-line px-6 py-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Shift protocol library</p>
            <DialogTitle className="font-display text-[24px] tracking-[-0.05em] text-ink">Author a protocol</DialogTitle>
            <DialogDescription className="text-[11px] leading-relaxed text-ink/52">Create a draft runbook first, then activate it when its operational owner has reviewed the final escalation path.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
            <ProtocolInput label="Protocol name" value={draft.name} onChange={(value) => setDraft((current) => ({ ...current, name: value }))} placeholder="e.g. Weekend service handover" required />
            <ProtocolInput label="Owner" value={draft.owner} onChange={(value) => setDraft((current) => ({ ...current, owner: value }))} placeholder="e.g. Customer Operations" required />
            <ProtocolInput label="Audience" value={draft.audience} onChange={(value) => setDraft((current) => ({ ...current, audience: value }))} placeholder="Teams or roles covered" required />
            <ProtocolInput label="Cadence" value={draft.cadence} onChange={(value) => setDraft((current) => ({ ...current, cadence: value }))} placeholder="e.g. Every weekend opening" required />
            <ProtocolInput label="Grace period" value={draft.gracePeriod} onChange={(value) => setDraft((current) => ({ ...current, gracePeriod: value }))} placeholder="e.g. 15 minutes" required />
            <ProtocolInput label="Escalation path" value={draft.escalation} onChange={(value) => setDraft((current) => ({ ...current, escalation: value }))} placeholder="Who receives an unfilled handoff?" required />
            <ProtocolTextArea label="Purpose and operating context" value={draft.description} onChange={(value) => setDraft((current) => ({ ...current, description: value }))} placeholder="Summarize the coverage or handover outcome this protocol protects." required />
            <ProtocolTextArea label="Checklist items" value={draft.checklist} onChange={(value) => setDraft((current) => ({ ...current, checklist: value }))} placeholder={"One concise action per line\nConfirm coverage\nAssign handover owner"} hint="One concise action per line. At least one item is required." required />
          </div>
          <DialogFooter className="border-t border-line px-6 py-4">
            <button type="button" onClick={() => setIsAuthoringOpen(false)} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[11px] font-semibold text-ink/55">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50] disabled:opacity-55"><Plus className="h-3.5 w-3.5" /> {isSubmitting ? "Creating…" : "Create draft"}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog></>;
}

function ProtocolInput({ label, value, onChange, placeholder, required }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; required?: boolean }) { return <label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">{label}</span><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] outline-none transition placeholder:text-ink/30 focus:border-ink/30" /></label>; }
function ProtocolTextArea({ label, value, onChange, placeholder, hint, required }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; hint?: string; required?: boolean }) { return <label className="sm:col-span-2"><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">{label}</span><textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} rows={4} className="mt-2 w-full resize-y rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] leading-relaxed outline-none transition placeholder:text-ink/30 focus:border-ink/30" />{hint ? <p className="mt-1.5 text-[10px] text-ink/42">{hint}</p> : null}</label>; }
function ProtocolWorkspaceState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) { return <section className="rounded-2xl border border-line bg-white p-6 text-center shadow-card sm:p-8"><BookOpenCheck className="mx-auto h-7 w-7 text-persimmon" /><h2 className="mt-4 font-display text-[22px] font-semibold tracking-[-0.05em] text-ink">{title}</h2><p className="mx-auto mt-2 max-w-md text-[11px] leading-relaxed text-ink/52">{description}</p>{action ? <div className="mt-5">{action}</div> : <div className="mt-5 h-2 w-32 animate-pulse rounded-full bg-fog mx-auto" />}</section>; }

function ProtocolDetail({ label, value }: { label: string; value: string }) {
  return <div><dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">{label}</dt><dd className="mt-1 text-[11px] leading-relaxed text-ink/64">{value}</dd></div>;
}

function LeaveManagementPanel({ applications, leaveState, employees, onCreate, onDecide }: { applications: LeaveApplication[]; leaveState: Record<string, LeaveApplication["status"]>; employees: AttendanceWorkforceMember[]; onCreate: () => void; onDecide: (requestId: string, status: Extract<LeaveApplication["status"], "Approved" | "Rejected">) => void }) {
  const [query, setQuery] = useState("");
  const summary = useMemo(() => summarizeLeaveApplications(applications, leaveState), [applications, leaveState]);
  const requests = useMemo(() => filterLeaveApplications(applications, leaveState, query, "All", "All"), [applications, leaveState, query]);
  const columns: DataColumn<LeaveApplication>[] = [
    { id: "employee", label: "Employee", sortable: true, sortValue: (row) => row.name, render: (row) => <div><p className="font-semibold text-ink">{row.name}</p><p className="mt-1 font-mono text-[9px] text-ink/35">{row.employeeId} · {row.schedule}</p></div> },
    { id: "type", label: "Leave type", sortable: true, sortValue: (row) => row.leaveType, render: (row) => <span className="text-[11px] text-ink/68">{row.leaveType}</span> },
    { id: "balance", label: "Balance", align: "right", sortable: true, sortValue: (row) => row.remaining, render: (row) => <span className="font-mono text-[10px] text-ink/58">{row.remaining} days</span> },
    { id: "status", label: "Status", sortable: true, sortValue: (row) => leaveState[row.id] ?? row.status, render: (row) => <StatusPill status={leaveState[row.id] ?? row.status} /> },
    { id: "action", label: "Review", align: "right", render: (row) => (leaveState[row.id] ?? row.status) === "Pending" ? <div className="flex justify-end gap-1.5"><button type="button" onClick={() => onDecide(row.id, "Approved")} className="inline-flex items-center gap-1 rounded-lg bg-mint px-2.5 py-1.5 text-[10px] font-semibold text-[#50715E]"><Check className="h-3 w-3" /> Approve</button><button type="button" onClick={() => onDecide(row.id, "Rejected")} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink/48" aria-label={`Reject ${row.name}'s leave request`}><X className="h-3 w-3" /></button></div> : <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink/32">Recorded</span> },
  ];
  return <div className="space-y-5"><section className="rounded-2xl bg-ink p-5 text-white shadow-card sm:p-6"><div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Leave desk</p><h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-0.055em]">Balance, plan, decide.</h2><p className="mt-3 max-w-[540px] text-[12px] leading-relaxed text-white/56">Review planned absences, create a request, and record decisions from the persisted leave register.</p></div><button type="button" onClick={onCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#D9533D]"><Plus className="h-3.5 w-3.5" /> Record request</button></div><div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4"><AttendanceStat label="Pending" value={`${summary.pending}`} accent={summary.pending > 0} /><AttendanceStat label="Approved" value={`${summary.approved}`} /><AttendanceStat label="Declined" value={`${summary.rejected}`} /><AttendanceStat label="Visible balance" value={`${summary.balanceTotal}d`} /></div></section><section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Request register</p><h3 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">Leave applications</h3></div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search leave requests" className="rounded-xl border border-line bg-fog/45 px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30 sm:w-[250px]" /></div><div className="mt-5"><DataTable rows={requests} columns={columns} getRowId={(row) => row.id} pageSize={6} emptyLabel="No leave applications match this search." /></div></section></div>;
}

function PersistedLeaveManagementPanel({ applications, leaveState, employees, onDecide }: { applications: LeaveApplication[]; leaveState: Record<string, LeaveApplication["status"]>; employees: AttendanceWorkforceMember[]; onDecide: (requestId: string, status: Extract<LeaveApplication["status"], "Approved" | "Rejected">) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<LeaveRequestDraft>(initialLeaveRequestDraft);
  const utils = trpc.useUtils();
  const createMutation = trpc.attendanceManagement.createLeave.useMutation({
    onSuccess: () => {
      void utils.attendanceManagement.listLeaveRequests.invalidate();
      setOpen(false);
      toast.success("Leave request recorded.");
    },
    onError: (error) => toast.error(error.message),
  });

  useEffect(() => {
    if (!draft.employeeId && employees[0]) setDraft((current) => ({ ...current, employeeId: employees[0]!.id }));
  }, [draft.employeeId, employees]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft.endDate < draft.startDate) {
      toast.error("The leave end date must be on or after the start date.");
      return;
    }
    createMutation.mutate({ ...draft, type: draft.type.trim(), reason: draft.reason.trim() || undefined });
  };

  return <>
    <LeaveManagementPanel applications={applications} leaveState={leaveState} employees={employees} onCreate={() => setOpen(true)} onDecide={onDecide} />
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="border-line bg-fog p-0 sm:max-w-[560px]"><form onSubmit={submit}><DialogHeader className="border-b border-line px-6 py-5"><p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ink/38">Leave desk</p><DialogTitle className="font-display text-[24px] tracking-[-0.05em] text-ink">Record leave request</DialogTitle><DialogDescription className="text-[11px] leading-relaxed text-ink/52">Create a persisted request for review in the leave register.</DialogDescription></DialogHeader><div className="grid gap-4 px-6 py-5 sm:grid-cols-2"><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Employee</span><select value={draft.employeeId} onChange={(event) => setDraft((current) => ({ ...current, employeeId: event.target.value }))} required className={shiftSelectClass}>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.department}</option>)}</select></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Leave type</span><input value={draft.type} onChange={(event) => setDraft((current) => ({ ...current, type: event.target.value }))} minLength={3} required className={shiftSelectClass} /></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Start date</span><input type="date" value={draft.startDate} onChange={(event) => setDraft((current) => ({ ...current, startDate: event.target.value }))} required className={shiftSelectClass} /></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">End date</span><input type="date" value={draft.endDate} min={draft.startDate} onChange={(event) => setDraft((current) => ({ ...current, endDate: event.target.value }))} required className={shiftSelectClass} /></label><label><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Remaining balance</span><input type="number" value={draft.remaining} min={0} max={365} onChange={(event) => setDraft((current) => ({ ...current, remaining: Number(event.target.value) }))} required className={shiftSelectClass} /></label><label className="sm:col-span-2"><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink/42">Reason <span className="normal-case tracking-normal text-ink/30">(optional)</span></span><textarea value={draft.reason} onChange={(event) => setDraft((current) => ({ ...current, reason: event.target.value }))} rows={3} maxLength={2000} className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] outline-none transition focus:border-ink/30" /></label></div><DialogFooter className="border-t border-line px-6 py-4"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-line bg-white px-4 py-2.5 text-[11px] font-semibold text-ink/55">Cancel</button><button type="submit" disabled={createMutation.isPending || !draft.employeeId} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white disabled:opacity-55"><Check className="h-3.5 w-3.5" /> {createMutation.isPending ? "Saving…" : "Record request"}</button></DialogFooter></form></DialogContent></Dialog>
  </>;
}
