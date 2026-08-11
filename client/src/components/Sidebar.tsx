/**
 * Civic Ledger visual reminder: the rail is the product's navigation spine;
 * active state uses the coral ledger rule and should never become a generic pill.
 */

import {
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CalendarClock,
  ChartNoAxesCombined,
  CircleHelp,
  Clock3,
  LayoutDashboard,
  MessageSquare,
  ReceiptText,
  Settings2,
  UsersRound,
  WalletCards,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { navigationSections } from "@/data/dashboard";
import { BrandMark } from "@/components/BrandMark";

const iconMap: Record<(typeof navigationSections)[number]["icon"], LucideIcon> = {
  dashboard: LayoutDashboard,
  people: UsersRound,
  clock: Clock3,
  wallet: WalletCards,
  receipt: ReceiptText,
  chart: ChartNoAxesCombined,
  briefcase: BriefcaseBusiness,
  message: MessageSquare,
  settings: Settings2,
};

type SidebarProps = {
  activeSection: string;
  open: boolean;
  onClose: () => void;
  onNavigate: (section: string) => void;
};

export function Sidebar({ activeSection, open, onClose, onNavigate }: SidebarProps) {
  return (
    <>
      <button
        className={`fixed inset-0 z-30 bg-ink/40 backdrop-blur-sm transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        aria-label="Close navigation"
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[268px] flex-col bg-ink px-5 py-6 text-white shadow-[18px_0_48px_rgba(22,37,54,0.12)] transition-transform duration-200 ease-out lg:static lg:translate-x-0 lg:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-start justify-between">
          <BrandMark />
          <button className="rounded-lg p-2 text-white/55 hover:bg-white/10 hover:text-white lg:hidden" onClick={onClose} aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-11 flex items-center justify-between px-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/35">Workspace</span>
          <span className="rounded-full bg-white/10 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">FY26</span>
        </div>

        <nav className="mt-4 space-y-1" aria-label="Primary navigation">
          {navigationSections.map((item) => {
            const Icon = iconMap[item.icon];
            const isActive = activeSection === item.label;
            return (
              <button
                key={item.label}
                onClick={() => onNavigate(item.label)}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[12px] transition-colors duration-150 ${isActive ? "bg-white/10 text-white" : "text-white/52 hover:bg-white/[0.06] hover:text-white/88"}`}
              >
                <span className={`absolute left-0 h-5 w-[3px] rounded-r-full bg-persimmon transition-opacity ${isActive ? "opacity-100" : "opacity-0"}`} />
                <Icon className={`h-[17px] w-[17px] shrink-0 ${isActive ? "text-persimmon" : "text-white/40 group-hover:text-white/72"}`} strokeWidth={1.8} />
                <span className="truncate">{item.label}</span>
                {item.label === "Messages" && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-persimmon" />}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/42">Today</span>
              <CalendarClock className="h-4 w-4 text-persimmon" strokeWidth={1.8} />
            </div>
            <p className="mt-3 font-display text-[22px] font-semibold tracking-[-0.04em]">18 Jun, 2026</p>
            <p className="mt-1 text-[11px] leading-relaxed text-white/42">A clear view of the people behind the plan.</p>
          </div>
          <div className="flex items-center justify-between px-3 text-white/42">
            <button className="flex items-center gap-2 text-[11px] hover:text-white" onClick={() => onNavigate("Help")}> <CircleHelp className="h-4 w-4" /> Help centre</button>
            <button className="rounded-lg p-1.5 hover:bg-white/10 hover:text-white" aria-label="Notifications" onClick={() => onNavigate("Notifications")}><Bell className="h-4 w-4" /></button>
          </div>
        </div>
      </aside>
    </>
  );
}
