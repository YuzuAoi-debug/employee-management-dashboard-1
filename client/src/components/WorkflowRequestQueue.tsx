/**
 * Civic Ledger visual reminder: approval is a visible operational handoff.
 * Keep the queue calm, status-forward, and explicit about who decides next.
 * Typography roles: Space Grotesk for display, DM Sans for interface copy,
 * IBM Plex Mono for compact ledger metadata.
 */

import { ArrowRightLeft, BriefcaseBusiness, Check, Clock3, X } from "lucide-react";
import { useMemo, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import type { RequestStatus, WorkflowRequest } from "@/data/dashboard";

type QueueFilter = "All" | RequestStatus;

const queueFilters: QueueFilter[] = ["All", "Pending", "Approved", "Rejected"];

export function WorkflowRequestQueue({
  requests,
  onUpdateStatus,
}: {
  requests: WorkflowRequest[];
  onUpdateStatus: (requestId: string, status: RequestStatus) => void;
}) {
  const [filter, setFilter] = useState<QueueFilter>("All");
  const visibleRequests = useMemo(
    () => (filter === "All" ? requests : requests.filter((request) => request.status === filter)),
    [filter, requests],
  );
  const counts = {
    All: requests.length,
    Pending: requests.filter((request) => request.status === "Pending").length,
    Approved: requests.filter((request) => request.status === "Approved").length,
    Rejected: requests.filter((request) => request.status === "Rejected").length,
  };

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-white p-5 font-sans shadow-card sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/38">
            Approval queue / employee status
          </p>
          <h2 className="mt-2 font-display text-[21px] font-semibold tracking-[-0.05em] text-ink">
            Transfer & promotion requests
          </h2>
          <p className="mt-2 max-w-[560px] font-sans text-[11px] leading-relaxed text-ink/52">
            Review lifecycle requests before they change the employee register. Approved actions update the profile record; rejected actions stay visible in the audit trail.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-ink/35">
          <Clock3 className="h-3.5 w-3.5" /> {counts.Pending} awaiting review
        </span>
      </div>

      <div
        className="flex gap-2 overflow-x-auto border-b border-line pb-3"
        role="tablist"
        aria-label="Workflow request status"
      >
        <span className="mr-1 h-[3px] w-8 shrink-0 self-center bg-persimmon" aria-hidden="true" />
        {queueFilters.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={filter === item}
            onClick={() => setFilter(item)}
            className={`shrink-0 rounded-full px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] transition ${
              filter === item
                ? "bg-ink text-white"
                : "bg-fog text-ink/45 hover:bg-butter/70 hover:text-ink"
            }`}
          >
            {item} <span className="ml-1 opacity-60">{counts[item]}</span>
          </button>
        ))}
      </div>

      {visibleRequests.length === 0 ? (
        <div className="rounded-xl bg-fog px-4 py-5 font-sans text-[11px] text-ink/52">
          No requests in this state.
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {visibleRequests.map((request) => (
            <article
              key={request.id}
              className="flex min-h-[205px] flex-col rounded-xl border border-line bg-fog/50 p-4 font-sans"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-persimmon shadow-sm">
                  {request.type === "transfer" ? (
                    <ArrowRightLeft className="h-4 w-4" />
                  ) : (
                    <BriefcaseBusiness className="h-4 w-4" />
                  )}
                </span>
                <StatusPill status={request.status} />
              </div>

              <div className="mt-4">
                <p className="font-display text-[12px] font-semibold tracking-[-0.02em] text-ink">
                  {request.employeeName}
                </p>
                <p className="mt-1 font-mono text-[9px] text-ink/35">
                  {request.id} · {request.type === "transfer" ? "Transfer" : "Promotion"}
                </p>
                <p className="mt-3 font-sans text-[11px] leading-relaxed text-ink/68">
                  {request.summary}
                </p>
              </div>

              <div className="mt-auto pt-4">
                <p className="font-mono text-[9px] leading-relaxed text-ink/38">
                  Requested {request.requestedAt} by {request.requestedBy}
                  <br />
                  Effective {request.effectiveDate}
                </p>

                {request.status === "Pending" ? (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(request.id, "Approved")}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 font-sans text-[10px] font-semibold text-white transition hover:bg-[#273B50] active:scale-[0.98]"
                    >
                      <Check className="h-3 w-3" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(request.id, "Rejected")}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 font-sans text-[10px] font-semibold text-ink/58 transition hover:border-persimmon/50 hover:text-persimmon active:scale-[0.98]"
                    >
                      <X className="h-3 w-3" /> Reject
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 font-mono text-[9px] text-ink/35">
                    Decision {request.decidedAt ?? "logged"}
                    {request.decidedBy ? ` · ${request.decidedBy}` : ""}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
