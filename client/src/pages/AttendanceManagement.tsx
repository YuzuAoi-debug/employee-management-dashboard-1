/**
 * Civic Ledger visual reminder: attendance views are operational logs. Make
 * time, presence, shift ownership, and approval state visible at a glance.
 */

import { CalendarDays, Check, Clock3, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DataTable, type DataColumn } from "@/components/DataTable";
import { SectionHeader } from "@/components/SectionHeader";
import { StatusPill } from "@/components/StatusPill";
import { attendanceEntries, leaveApplications, type AttendanceEntry, type LeaveApplication } from "@/data/dashboard";

type AttendanceTab = "Daily Log" | "Attendance Log" | "Shift Management" | "Shift Roster" | "Leave Management" | "Shift Protocols";
const tabs: AttendanceTab[] = ["Daily Log", "Attendance Log", "Shift Management", "Shift Roster", "Leave Management", "Shift Protocols"];

export function AttendanceManagement() {
  const [activeTab, setActiveTab] = useState<AttendanceTab>("Daily Log");
  const [query, setQuery] = useState("");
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

  return <section className="space-y-7"><SectionHeader eyebrow="Attendance log / management" title="Presence & leave" description="Move between daily logs, shift controls, roster planning, leave approvals, and protocol templates from one operational tab." action={<button type="button" onClick={() => toast.info("New attendance event form is ready for API wiring.")} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]"><Plus className="h-3.5 w-3.5" /> New record</button>} />
    <div className="-mx-1 flex gap-1 overflow-x-auto pb-1">{tabs.map((tab) => <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`whitespace-nowrap rounded-xl px-3 py-2 text-[10px] font-semibold transition ${activeTab === tab ? "bg-ink text-white" : "text-ink/45 hover:bg-white hover:text-ink"}`}>{tab}</button>)}</div>
    {activeTab === "Daily Log" || activeTab === "Attendance Log" ? <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-line bg-white p-5 shadow-card"><Clock3 className="h-4 w-4 text-persimmon" /><p className="mt-5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">Present today</p><p className="mt-2 font-display text-[28px] font-semibold tracking-[-0.06em]">218</p></div><div className="rounded-2xl border border-line bg-white p-5 shadow-card"><CalendarDays className="h-4 w-4 text-[#50715E]" /><p className="mt-5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">Open leave requests</p><p className="mt-2 font-display text-[28px] font-semibold tracking-[-0.06em]">03</p></div><div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">Attendance rate</p><p className="mt-7 font-display text-[28px] font-semibold tracking-[-0.06em]">87.9%</p></div></div><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display text-[17px] font-semibold tracking-[-0.045em]">{activeTab === "Daily Log" ? "Daily log" : "Attendance log"}</h2><p className="mt-1 text-[11px] text-ink/42">Name, ID, log type, timestamp, work duration, and pay adjustments.</p></div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search attendance records" className="rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] outline-none shadow-card focus:border-ink/30 sm:w-[250px]" /></div><DataTable rows={filteredAttendance} columns={dailyColumns} getRowId={(row) => row.id} pageSize={5} emptyLabel="No attendance records match this search." /></div> : activeTab === "Leave Management" ? <div className="space-y-4"><div><h2 className="font-display text-[17px] font-semibold tracking-[-0.045em]">Leave applications dashboard</h2><p className="mt-1 text-[11px] text-ink/42">Review remaining allowance, leave type, schedule, and approval state.</p></div><DataTable rows={leaveApplications} columns={leaveColumns} getRowId={(row) => row.id} pageSize={5} emptyLabel="No leave applications are waiting." /></div> : <OperationalPlaceholder tab={activeTab} />}
  </section>;
}

function OperationalPlaceholder({ tab }: { tab: AttendanceTab }) {
  const configs: Record<Exclude<AttendanceTab, "Daily Log" | "Attendance Log" | "Leave Management">, { title: string; description: string; items: string[] }> = { "Shift Management": { title: "Shift management", description: "Assign, remove, and relocate shifts with the operating calendar close at hand.", items: ["Assign shift", "Remove shift", "Relocation assignment"] }, "Shift Roster": { title: "Shift roster", description: "Review the Monday–Friday schedule by employee and spot coverage gaps before they become exceptions.", items: ["Mon", "Tue", "Wed", "Thu", "Fri"] }, "Shift Protocols": { title: "Shift protocol templates", description: "Create repeatable shift policy templates for teams with different hours, locations, and escalation rules.", items: ["Create protocol template", "Set grace period", "Define escalation owner"] } };
  const config = configs[tab as keyof typeof configs];
  return <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]"><div className="rounded-2xl bg-ink p-7 text-white"><div className="h-[3px] w-10 bg-persimmon" /><h2 className="mt-6 font-display text-[25px] font-semibold tracking-[-0.05em]">{config.title}</h2><p className="mt-3 max-w-[460px] text-[12px] leading-relaxed text-white/55">{config.description}</p><div className="mt-8 grid gap-2 sm:grid-cols-3">{config.items.map((item) => <button key={item} type="button" onClick={() => toast.info(`${item} is mapped for the next API integration.`)} className="rounded-xl border border-white/12 bg-white/[0.06] px-3 py-3 text-left text-[11px] text-white/78 transition hover:bg-white/10">{item}</button>)}</div></div><div className="rounded-2xl border border-line bg-white p-7 shadow-card"><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/35">Next record</p><p className="mt-6 font-display text-[24px] font-semibold tracking-[-0.05em]">A quiet control surface for the next operational decision.</p><p className="mt-3 text-[12px] leading-relaxed text-ink/48">This view is connected to the workbook subtab structure and ready to accept its backend data contract without changing the shared shell.</p></div></div>;
}
