/**
 * Civic Ledger visual reminder: secondary modules stay useful even before
 * their full backend wiring arrives. Show the workbook's subtab vocabulary and
 * a clear next action rather than a dead-end placeholder.
 */

import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { SectionHeader } from "@/components/SectionHeader";
import type { SectionLabel } from "@/lib/routes";

const subtabMap: Partial<Record<SectionLabel, string[]>> = {
  "Payroll Management": ["Salary Structure", "Salary Structure Assignment", "Payroll Entry", "Salary Slip", "Income Tax Slab", "Tax Exemption Declaration"],
  "Expenses / Claims": ["Claims", "Advance Requests"],
  "Employee Performance": ["Reviews", "Goals", "Check-ins", "Employee Performance"],
  "Recruitment Module": ["Open Positions", "Candidates", "Interviews", "Offers"],
  Messages: ["Inbox", "Announcements", "People requests"],
  Settings: ["Workspace profile", "Policies", "Integrations", "Organizational chart"],
};

const descriptionMap: Partial<Record<SectionLabel, string>> = {
  "Payroll Management": "Manage salary structures, payroll entries, salary slips, tax slabs, and employee exemption declarations.",
  "Expenses / Claims": "Review claims and advance requests with claimant identity, evidence, amount, priority, and approval state in view.",
  "Employee Performance": "Keep review cycles, goals, check-ins, and performance signals in one calm operating surface.",
  "Recruitment Module": "Move open roles and candidate workflows through one structured hiring workspace.",
  Messages: "Keep people requests, announcements, and operational conversations easy to find and action.",
  Settings: "Shape the workspace profile, policies, integrations, and organizational structure behind the employee system.",
};

export function SectionWorkspace({ section }: { section: SectionLabel }) {
  const subtabs = subtabMap[section] ?? ["Dashboard", "Records", "Settings"];
  return <section className="space-y-7"><SectionHeader eyebrow={`${section} / workbook subtab`} title={section} description={descriptionMap[section] ?? "A focused Employee Ops workspace for the next operational decision."} action={<button type="button" onClick={() => toast.info(`${subtabs[0]} is ready for API wiring.`)} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]">Open {subtabs[0]} <ArrowUpRight className="h-3.5 w-3.5" /></button>} />
    <div className="flex gap-1 overflow-x-auto pb-1">{subtabs.map((tab, index) => <button key={tab} type="button" onClick={() => toast.info(`${tab} tab is mapped to the workbook and ready for API wiring.`)} className={`whitespace-nowrap rounded-xl px-3 py-2 text-[10px] font-semibold transition ${index === 0 ? "bg-ink text-white" : "text-ink/45 hover:bg-white hover:text-ink"}`}>{tab}</button>)}</div>
    <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]"><div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8"><div className="h-[3px] w-10 bg-persimmon" /><div className="mt-7 grid gap-3 sm:grid-cols-3"><Metric label="Records in view" value="24" /><Metric label="Needs attention" value="03" /><Metric label="Last sync" value="4m" /></div><div className="mt-8 space-y-3">{subtabs.slice(0, 4).map((item, index) => <button key={item} type="button" onClick={() => toast.info(`${item} is ready for detailed route wiring.`)} className="flex w-full items-center justify-between rounded-xl border border-line bg-fog/55 px-4 py-4 text-left transition hover:border-ink/25 hover:bg-fog"><div><p className="font-medium text-[12px] text-ink">{item}</p><p className="mt-1 font-mono text-[9px] text-ink/35">Workbook subtab / record surface {String(index + 1).padStart(2, "0")}</p></div><ArrowUpRight className="h-4 w-4 text-ink/30" /></button>)}</div></div><div className="rounded-2xl bg-[#EAF0E9] p-6 shadow-card sm:p-8"><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/38">Module note</p><h2 className="mt-6 font-display text-[26px] font-semibold tracking-[-0.06em]">A route for the work behind the numbers.</h2><p className="mt-4 text-[12px] leading-relaxed text-ink/58">The shared shell keeps these future modules visually consistent while the mock data contracts evolve toward FastAPI or Flask endpoints.</p></div></div>
  </section>;
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-xl bg-fog p-4"><span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/35">{label}</span><p className="mt-3 font-display text-[24px] font-semibold tracking-[-0.06em]">{value}</p></div>; }
