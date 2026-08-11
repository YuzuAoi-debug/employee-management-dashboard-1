/**
 * Civic Ledger visual reminder: the top bar is a quiet orientation layer;
 * search and context actions should remain visually secondary to page content.
 */

import { Bell, ChevronDown, Menu, Search, SlidersHorizontal } from "lucide-react";

type TopNavProps = {
  onMenuClick: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  onNotify: () => void;
  activeSection: string;
};

export function TopNav({ onMenuClick, search, onSearchChange, onNotify, activeSection }: TopNavProps) {
  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-line bg-fog/90 px-5 backdrop-blur-xl lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button className="rounded-xl p-2 text-ink/55 hover:bg-white hover:text-ink lg:hidden" onClick={onMenuClick} aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden items-center gap-2 text-[11px] text-ink/40 sm:flex">
          <span>Workspace</span><span className="text-ink/20">/</span><span className="font-medium text-ink/70">{activeSection}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <label className="group hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 transition-colors focus-within:border-ink/30 md:flex">
          <Search className="h-4 w-4 text-ink/35 group-focus-within:text-persimmon" strokeWidth={1.8} />
          <input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search employees, teams..." className="w-[190px] bg-transparent text-[11px] text-ink outline-none placeholder:text-ink/30 lg:w-[230px]" />
          <span className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[9px] text-ink/30">⌘ K</span>
        </label>
        <button className="rounded-xl border border-line bg-white p-2.5 text-ink/55 transition hover:border-ink/20 hover:text-ink" aria-label="Filter workspace"><SlidersHorizontal className="h-[17px] w-[17px]" strokeWidth={1.8} /></button>
        <button onClick={onNotify} className="relative rounded-xl border border-line bg-white p-2.5 text-ink/55 transition hover:border-ink/20 hover:text-ink" aria-label="Open notifications"><Bell className="h-[17px] w-[17px]" strokeWidth={1.8} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-persimmon ring-2 ring-white" /></button>
        <button className="flex items-center gap-2 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-2.5 text-left transition hover:border-ink/20" aria-label="Open profile menu">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink font-display text-[11px] font-bold text-white">MC</span>
          <span className="hidden text-[11px] font-medium text-ink sm:block">Maya Chen</span>
          <ChevronDown className="hidden h-3.5 w-3.5 text-ink/35 sm:block" />
        </button>
      </div>
    </header>
  );
}
