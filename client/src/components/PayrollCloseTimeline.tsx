import type { PayrollCloseAuditEvent } from "@/lib/payroll";

const roleLabel: Record<PayrollCloseAuditEvent["actorRole"], string> = {
  payroll_ops: "Payroll Ops",
  people_finance: "People Finance",
  finance_controller: "Finance Controller",
  admin: "Administrator",
  user: "System user",
};

export function PayrollCloseTimeline({ events, runCode }: { events: PayrollCloseAuditEvent[]; runCode?: string }) {
  const items = events.filter((event) => !runCode || event.runCode === runCode).slice(0, 8);
  if (!items.length) return <section className="rounded-2xl border border-dashed border-line bg-fog/45 p-5"><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/38">Closing audit</p><p className="mt-2 text-[12px] text-ink/54">No close events have been recorded for this run yet.</p></section>;
  return <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/38">Closing audit</p><h3 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.05em] text-ink">Control trail</h3><p className="mt-1 text-[11px] text-ink/48">A server-recorded account of each request, tier decision, and posting event.</p></div><span className="font-mono text-[9px] text-ink/38">{items.length} events</span></div><ol className="mt-5 space-y-0">{items.map((event, index) => <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0"><span className="relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line bg-fog font-mono text-[9px] text-ink/55">{event.tierLevel ?? "•"}</span>{index < items.length - 1 && <span className="absolute left-3 top-7 h-[calc(100%-8px)] border-l border-line" aria-hidden="true" />}<div className="min-w-0"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="text-[11px] font-semibold text-ink">{event.title}</p>{event.tierLevel && <span className="rounded-full bg-mint px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-[#50715E]">Tier {event.tierLevel}</span>}</div><p className="mt-1 text-[10px] leading-relaxed text-ink/54">{event.detail}</p><p className="mt-2 font-mono text-[9px] uppercase tracking-[0.08em] text-ink/38">{event.actorName} · {roleLabel[event.actorRole]} · {new Date(event.occurredAt).toLocaleString()}</p></div></li>)}</ol></section>;
}
