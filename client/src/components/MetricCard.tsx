/**
 * Civic Ledger visual reminder: metrics lead with the number, not a decorative
 * icon. Deltas are monospaced annotations and each card has a distinct signal tone.
 */

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

type MetricCardProps = {
  label: string;
  value: string;
  delta: string;
  note: string;
  tone: "coral" | "mint" | "butter" | "blue";
};

const toneStyles = {
  coral: "bg-[#FCE8E3] text-persimmon",
  mint: "bg-mint text-[#50715E]",
  butter: "bg-butter text-[#8A6C2C]",
  blue: "bg-[#E8EEF6] text-[#526C89]",
};

export function MetricCard({ label, value, delta, note, tone }: MetricCardProps) {
  const numericDelta = delta.startsWith("+") ? "up" : delta.startsWith("−") ? "down" : "flat";
  return (
    <article className="group rounded-2xl border border-line bg-white p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover sm:p-5">
      <div className="mb-4 h-[2px] w-9 bg-persimmon transition-all duration-200 group-hover:w-14" />
      <div className="flex items-start justify-between gap-3">
        <span className="max-w-[150px] font-mono text-[9px] uppercase leading-snug tracking-[0.12em] text-ink/45">{label}</span>
        <span className={`grid h-7 w-7 place-items-center rounded-lg ${toneStyles[tone]}`}>
          {numericDelta === "up" ? <ArrowUpRight className="h-3.5 w-3.5" /> : numericDelta === "down" ? <ArrowDownRight className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
        </span>
      </div>
      <div className="mt-5 flex items-end justify-between gap-2">
        <span className="font-display text-[30px] font-semibold tracking-[-0.06em] text-ink">{value}</span>
        <span className="font-mono text-[11px] font-medium text-ink/55">{delta}</span>
      </div>
      <p className="mt-1 text-[10px] text-ink/35">{note}</p>
    </article>
  );
}
