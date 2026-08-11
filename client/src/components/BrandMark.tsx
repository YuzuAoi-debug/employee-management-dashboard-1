/**
 * Civic Ledger visual reminder: brand mark is geometric, quiet, and visible;
 * do not replace it with a default text logo or tiny favicon-only treatment.
 */

type BrandMarkProps = {
  compact?: boolean;
};

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-3" aria-label="Employee Ops">
      <img
        src="/manus-storage/civic-ledger-mark_d40ca04a.png"
        alt=""
        className={compact ? "h-8 w-8" : "h-10 w-10"}
      />
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[15px] font-bold tracking-[-0.05em] text-white">employee ops</div>
          <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white/45">people systems</div>
        </div>
      )}
    </div>
  );
}
