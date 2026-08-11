/**
 * Civic Ledger visual reminder: density controls should feel like a compact
 * register switch—quiet, explicit, and easy to scan beside table controls.
 */

import { Minus, Plus } from "lucide-react";
import { useDensity, type DisplayDensity } from "@/contexts/DensityContext";

const options: Array<{ value: DisplayDensity; label: string; icon: typeof Plus }> = [
  { value: "comfortable", label: "Comfortable", icon: Plus },
  { value: "compact", label: "Compact", icon: Minus },
];

export function DensityToggle({ className = "" }: { className?: string }) {
  const { density, setDensity } = useDensity();

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-xl border border-line bg-white p-1 shadow-card ${className}`}
      role="group"
      aria-label="Display density"
    >
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={density === value}
          onClick={() => setDensity(value)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] transition active:scale-[0.98] ${
            density === value ? "bg-ink text-white" : "text-ink/42 hover:bg-fog hover:text-ink"
          }`}
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          <span className="hidden sm:inline">{label}</span>
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}
