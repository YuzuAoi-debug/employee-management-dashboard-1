/**
 * Civic Ledger visual reminder: this page is an asymmetric operational spread,
 * not a centered card grid. Warm fog, ink navy, and persimmon establish hierarchy.
 * The page boundary is intentionally Next.js-friendly and can move to app/page.tsx.
 */

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Filter, MoreHorizontal, Plus, Search, Sparkles, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { EmployeeDrawer } from "@/components/EmployeeDrawer";
import { EmployeeTable } from "@/components/EmployeeTable";
import { MetricCard } from "@/components/MetricCard";
import { Sidebar } from "@/components/Sidebar";
import { TopNav } from "@/components/TopNav";
import { activityFeed, attendanceSeries, departmentMix, employees as mockEmployees, upcomingItems, workforceMetrics, type Employee } from "@/data/dashboard";
import { fetchEmployees } from "@/lib/api-client";

function AttendanceChart() {
  const max = Math.max(...attendanceSeries);
  return <div className="mt-5 flex h-[116px] items-end gap-2 sm:gap-3">{attendanceSeries.map((value, index) => <div key={`${value}-${index}`} className="group flex h-full flex-1 flex-col justify-end gap-2"><div className="relative flex flex-1 items-end"><div className="w-full rounded-t-[5px] bg-[#E8EEF6] transition-colors group-hover:bg-[#C9D8EA]" style={{ height: `${(value / max) * 100}%` }} /><span className="absolute -top-5 left-1/2 -translate-x-1/2 font-mono text-[9px] text-ink/0 transition group-hover:text-ink/55">{value}</span></div><span className="font-mono text-[9px] text-ink/30">{["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][index]}</span></div>)}</div>;
}

function DepartmentBreakdown() {
  return <div className="mt-5 space-y-3">{departmentMix.map((department) => <div key={department.label} className="flex items-center gap-3"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: department.color }} /><span className="min-w-0 flex-1 truncate text-[11px] text-ink/62">{department.label}</span><span className="font-mono text-[10px] text-ink/45">{department.value}%</span><div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-fog sm:block"><div className="h-full rounded-full" style={{ backgroundColor: department.color, width: `${department.value * 2.5}%` }} /></div></div>)}</div>;
}

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [directorySearch, setDirectorySearch] = useState("");
  const [employees, setEmployees] = useState<Employee[]>(mockEmployees);
  const [isEmployeesLoading, setIsEmployeesLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    let isCancelled = false;
    setIsEmployeesLoading(true);
    fetchEmployees()
      .then((nextEmployees) => {
        if (!isCancelled) setEmployees(nextEmployees);
      })
      .catch(() => toast.error("Employee API unavailable — showing local workspace data."))
      .finally(() => {
        if (!isCancelled) setIsEmployeesLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const filteredEmployees = useMemo(() => {
    const query = directorySearch.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter((employee) => [employee.name, employee.id, employee.department, employee.location, employee.status].some((field) => field.toLowerCase().includes(query)));
  }, [directorySearch, employees]);

  const handleNavigation = (section: string) => {
    setActiveSection(section);
    setSidebarOpen(false);
    if (section !== "Dashboard") toast.info(`${section} view is mapped in the workbook and ready for the next route build.`);
  };

  const handleNotify = () => toast("3 updates need your attention", { description: "Leave requests, onboarding, and a policy review are waiting." });

  return <div className="min-h-screen bg-fog text-ink">
    <div className="flex min-h-screen">
      <Sidebar activeSection={activeSection} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onNavigate={handleNavigation} />
      <div className="min-w-0 flex-1">
        <TopNav onMenuClick={() => setSidebarOpen(true)} search={search} onSearchChange={setSearch} onNotify={handleNotify} />
        <main className="px-5 py-7 lg:px-8 lg:py-9">
          <div className="mx-auto max-w-[1500px]">
            <section className="relative overflow-hidden rounded-[22px] bg-ink px-6 py-7 text-white shadow-[0_14px_40px_rgba(22,37,54,0.12)] sm:px-8 sm:py-8">
              <img src="/manus-storage/civic-ledger-paper-field_e4b3635e.png" alt="" className="absolute inset-y-0 right-0 h-full w-[58%] object-cover object-left opacity-55 mix-blend-screen" />
              <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/92 to-ink/25" />
              <div className="relative z-10 max-w-[640px]"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.17em] text-white/45"><span className="h-[3px] w-9 bg-persimmon" />Employee Ops / Daily brief</div><h1 className="mt-5 max-w-[520px] font-display text-[33px] font-semibold leading-[0.98] tracking-[-0.065em] sm:text-[42px]">Good morning, Maya.<br /><span className="text-white/52">Here is your people pulse.</span></h1><p className="mt-5 max-w-[420px] text-[12px] leading-relaxed text-white/55">The workforce is steady, attendance is ahead of plan, and three people operations items need a closer look.</p><div className="mt-7 flex flex-wrap items-center gap-3"><button onClick={() => document.getElementById("directory")?.scrollIntoView({ behavior: "smooth" })} className="flex items-center gap-2 rounded-xl bg-persimmon px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#F47760]"><span>Open employee directory</span><ArrowUpRight className="h-3.5 w-3.5" /></button><button onClick={() => toast.info("Workspace briefing exported as a PDF in the backend-ready version.")} className="rounded-xl border border-white/15 px-4 py-2.5 text-[11px] font-medium text-white/68 transition hover:border-white/30 hover:text-white">Export briefing</button></div></div>
              <div className="absolute bottom-5 right-6 hidden items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-white/35 xl:flex"><span className="h-[2px] w-8 bg-persimmon/80" /><span>Record 06 / Human systems, clearly seen</span></div>
            </section>

            <section className="mt-7 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">{workforceMetrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}</section>

            <section className="mt-7 grid gap-4 xl:grid-cols-[1.35fr_0.8fr_0.8fr]">
              <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="mb-4 h-[3px] w-10 bg-persimmon" /><div className="flex items-start justify-between"><div><div className="flex items-center gap-2"><h2 className="font-display text-[16px] font-semibold tracking-[-0.04em]">Attendance overview</h2></div><p className="mt-1 font-mono text-[10px] text-ink/38">Presence rate / last 12 months</p></div><button className="rounded-lg p-1.5 text-ink/35 hover:bg-fog hover:text-ink" onClick={() => toast.info("Attendance reporting filters are ready for API wiring.")}><MoreHorizontal className="h-4 w-4" /></button></div><div className="mt-6 flex items-end justify-between gap-3"><div><span className="font-display text-[34px] font-semibold tracking-[-0.06em]">87.9%</span><div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-[#50715E]"><TrendingUp className="h-3.5 w-3.5" /> 4.2% above target</div></div><div className="rounded-lg bg-mint px-2.5 py-2 font-mono text-[10px] text-[#50715E]">Target 83.7%</div></div><AttendanceChart /></article>
              <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="mb-4 h-[3px] w-10 bg-persimmon" /><div className="flex items-start justify-between"><div><h2 className="font-display text-[16px] font-semibold tracking-[-0.04em]">Department mix</h2><p className="mt-1 font-mono text-[10px] text-ink/38">248 people / by function</p></div><button className="rounded-lg p-1.5 text-ink/35 hover:bg-fog hover:text-ink" onClick={() => toast.info("Department mix is ready for drill-down.")}><ArrowUpRight className="h-4 w-4" /></button></div><div className="mx-auto mt-6 grid h-[118px] w-[118px] place-items-center rounded-full" style={{ background: "conic-gradient(#162536 0 34%, #6E87A0 34% 56%, #F06449 56% 74%, #D9E8D5 74% 88%, #E8D7A8 88% 100%)" }}><div className="grid h-[76px] w-[76px] place-items-center rounded-full bg-white"><span className="font-display text-[24px] font-semibold tracking-[-0.06em]">248</span></div></div><DepartmentBreakdown /></article>
              <article className="relative overflow-hidden rounded-2xl bg-[#EAF0E9] p-5 shadow-card sm:p-6"><div className="mb-4 h-[3px] w-10 bg-persimmon" /><img src="/manus-storage/civic-ledger-people-pulse_68b8b7b8.png" alt="" className="absolute -bottom-2 -right-3 h-32 w-32 mix-blend-multiply opacity-80" /><div className="relative z-10"><div className="flex items-center gap-2"><h2 className="font-display text-[16px] font-semibold tracking-[-0.04em]">People pulse</h2></div><p className="mt-1 max-w-[160px] font-mono text-[10px] leading-relaxed text-ink/38">Signals / worth following</p><div className="mt-8 space-y-3"><div><span className="font-display text-[25px] font-semibold tracking-[-0.05em]">92%</span><p className="font-mono text-[10px] text-ink/45">engagement sentiment</p></div><div><span className="font-display text-[25px] font-semibold tracking-[-0.05em]">06</span><p className="font-mono text-[10px] text-ink/45">check-ins due this week</p></div></div><button className="mt-6 flex items-center gap-1.5 text-[11px] font-semibold text-ink hover:text-persimmon" onClick={() => handleNavigation("Employee Performance")}><span>Review pulse</span><ArrowUpRight className="h-3.5 w-3.5" /></button></div></article>
            </section>

            <section id="directory" className="mt-7 grid gap-4 xl:grid-cols-[1fr_330px]">
              <article className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="flex flex-col gap-4 border-b border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><div className="flex items-center gap-2"><span className="h-4 w-[3px] rounded-full bg-persimmon" /><h2 className="font-display text-[17px] font-semibold tracking-[-0.045em]">Employee directory</h2></div><p className="mt-1 font-mono text-[10px] text-ink/38">Record view / workforce ready for the next action</p></div><button className="flex items-center justify-center gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#273B50]" onClick={() => toast.success("Add employee form is ready for the onboarding route.")}><Plus className="h-3.5 w-3.5" /> Add employee</button></div><div className="flex flex-col gap-3 border-b border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><label className="flex items-center gap-2 rounded-xl border border-line bg-fog px-3 py-2 focus-within:border-ink/30 sm:max-w-[300px]"><Search className="h-4 w-4 text-ink/35" strokeWidth={1.8} /><input value={directorySearch} onChange={(event) => setDirectorySearch(event.target.value)} placeholder="Search directory" className="w-full bg-transparent text-[11px] outline-none placeholder:text-ink/35" /></label><div className="flex items-center gap-3"><span className="font-mono text-[10px] text-ink/35">{isEmployeesLoading ? "Syncing records" : `${filteredEmployees.length} of ${employees.length} shown`}</span><button className="flex items-center gap-1.5 text-[11px] font-medium text-ink/50 hover:text-ink" onClick={() => toast.info("Directory filters will connect to department, location, and status queries.")}><Filter className="h-3.5 w-3.5" /> Filter <ChevronDown className="h-3.5 w-3.5" /></button></div></div><EmployeeTable employees={filteredEmployees} isLoading={isEmployeesLoading} searchQuery={directorySearch} onClearSearch={() => setDirectorySearch("")} onCreateEmployee={() => toast.success("Add employee form is ready for the onboarding route.")} onOpenProfile={setSelectedEmployee} /><div className="flex justify-end border-t border-line px-5 py-3.5 sm:px-6"><button className="flex items-center gap-1.5 text-[11px] font-semibold text-ink hover:text-persimmon" onClick={() => toast.info("Employee list route is ready for pagination.")}>View full employee list <ArrowUpRight className="h-3.5 w-3.5" /></button></div></article>

              <div className="space-y-4"><article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex items-start justify-between"><div><h2 className="font-display text-[16px] font-semibold tracking-[-0.04em]">Recent activity</h2><p className="mt-1 text-[11px] text-ink/42">Across your workspace</p></div><button className="rounded-lg p-1.5 text-ink/35 hover:bg-fog hover:text-ink" onClick={() => toast.info("Activity history route is ready for API wiring.")}><MoreHorizontal className="h-4 w-4" /></button></div><div className="mt-5 space-y-4">{activityFeed.map((item) => <div key={item.name + item.time} className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[10px] font-semibold text-ink/72" style={{ backgroundColor: item.color }}>{item.initials}</span><div className="min-w-0"><p className="text-[11px] leading-relaxed text-ink/70"><span className="font-semibold text-ink">{item.name}</span> {item.action}</p><p className="mt-1 font-mono text-[9px] text-ink/32">{item.time}</p></div></div>)}</div></article><article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex items-start justify-between"><div><h2 className="font-display text-[16px] font-semibold tracking-[-0.04em]">Coming up</h2><p className="mt-1 text-[11px] text-ink/42">The next few workflow beats</p></div><button className="rounded-lg p-1.5 text-ink/35 hover:bg-fog hover:text-ink" onClick={() => toast.info("Calendar integrations are planned for the settings route.")}><MoreHorizontal className="h-4 w-4" /></button></div><div className="mt-5 space-y-3">{upcomingItems.map((item) => <div key={item.label} className="flex items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-fog"><span className="font-display text-[15px] font-semibold tracking-[-0.05em]">{item.date}</span><span className="-mt-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-persimmon">{item.month}</span></div><div className="min-w-0"><p className="truncate text-[11px] font-semibold text-ink">{item.label}</p><p className="mt-1 truncate font-mono text-[9px] text-ink/35">{item.meta}</p></div></div>)}</div></article></div>
            </section>

            <footer className="mt-8 flex flex-col gap-2 border-t border-line py-5 text-[10px] text-ink/35 sm:flex-row sm:items-center sm:justify-between"><span>Employee Ops · Workspace FY26</span><span className="font-mono uppercase tracking-[0.12em]">Data last synced 4 min ago</span></footer>
          </div>
        </main>
      </div>
    </div>
    <EmployeeDrawer employee={selectedEmployee} onClose={() => setSelectedEmployee(null)} />
  </div>;
}
