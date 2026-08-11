/**
 * Civic Ledger visual reminder: the audit trail reads like a living personnel
 * ledger—quiet chronology, explicit state, and a coral rule for the decision.
 */

import { ArrowRightLeft, BriefcaseBusiness, Clock3 } from "lucide-react";
import { StatusPill } from "@/components/StatusPill";
import type { EmployeeAuditEvent } from "@/data/dashboard";

export function EmployeeAuditTimeline({ events }: { events: EmployeeAuditEvent[] }) {
  return <section className="mt-8 border-t border-line pt-6">
    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/35"><Clock3 className="h-3.5 w-3.5" />Promotion & transfer history</div>
    {events.length === 0 ? <div className="mt-4 rounded-xl bg-fog px-4 py-4 text-[11px] leading-relaxed text-ink/52">No promotion or transfer events have been recorded for this employee yet.</div> : <div className="relative mt-5 pl-7">
      <span className="absolute bottom-2 left-[9px] top-2 w-px bg-line" aria-hidden="true" />
      <div className="space-y-5">
        {events.map((event) => <article key={event.id} className="relative">
          <span className={`absolute -left-7 top-0.5 grid h-[19px] w-[19px] place-items-center rounded-full border-4 border-white ${event.status === "Approved" ? "bg-mint text-[#50715E]" : event.status === "Rejected" ? "bg-[#FCE8E3] text-persimmon" : "bg-butter text-[#8A6C2C]"}`} aria-hidden="true">{event.type === "transfer" ? <ArrowRightLeft className="h-2.5 w-2.5" /> : <BriefcaseBusiness className="h-2.5 w-2.5" />}</span>
          <div className="rounded-xl border border-line bg-white px-3.5 py-3 shadow-[0_5px_18px_rgba(22,37,54,0.04)]"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[11px] font-semibold text-ink">{event.title}</p><p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/35">{event.date} · {event.actor}</p></div><StatusPill status={event.status} /></div><p className="mt-3 text-[10px] leading-relaxed text-ink/58">{event.detail}</p>{event.decidedAt && <p className="mt-2 font-mono text-[9px] text-ink/35">Decision logged {event.decidedAt}{event.decidedBy ? ` by ${event.decidedBy}` : ""}</p>}</div>
        </article>)}
      </div>
    </div>}
  </section>;
}
