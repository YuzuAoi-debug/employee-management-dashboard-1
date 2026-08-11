/**
 * Civic Ledger visual reminder: every operational subtab starts with a coral
 * rule, a concise record label, and a title that makes the next action clear.
 */

import type { ReactNode } from "react";

type SectionHeaderProps = { eyebrow: string; title: string; description: string; action?: ReactNode };

export function SectionHeader({ eyebrow, title, description, action }: SectionHeaderProps) {
  return <div className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.17em] text-ink/38"><span className="h-[3px] w-9 bg-persimmon" />{eyebrow}</div><h1 className="mt-4 font-display text-[32px] font-semibold leading-none tracking-[-0.06em] text-ink sm:text-[42px]">{title}</h1><p className="mt-3 max-w-[620px] text-[12px] leading-relaxed text-ink/48">{description}</p></div>{action}</div>;
}
