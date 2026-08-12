export type ShiftProtocolStatus = "Active" | "Draft";

export type ShiftProtocol = {
  id: string;
  name: string;
  code: string;
  status: ShiftProtocolStatus;
  owner: string;
  audience: string;
  cadence: string;
  gracePeriod: string;
  escalation: string;
  description: string;
  checklist: string[];
  reviewCount: number;
  lastReviewedAt: Date | null;
};

export const shiftProtocols: ShiftProtocol[] = [
  {
    id: "PROTO-CORE",
    name: "Core collaboration cover",
    code: "CORE",
    status: "Active",
    owner: "People Operations",
    audience: "Design · People · Revenue",
    cadence: "Mon–Fri · 09:00–18:00",
    gracePeriod: "10 minutes",
    escalation: "Notify the shift owner after two missed check-ins.",
    description: "Maintains a reliable collaboration window across office and hybrid teams.",
    checklist: ["Confirm coverage by 08:45", "Log late arrivals after the grace period", "Hand off live issues to the on-call owner"],
    reviewCount: 0,
    lastReviewedAt: null,
  },
  {
    id: "PROTO-FLEX",
    name: "Flexible coverage window",
    code: "FLEX",
    status: "Active",
    owner: "Regional Operations",
    audience: "Customer Success · Support",
    cadence: "Mon–Fri · 08:00–17:00",
    gracePeriod: "15 minutes",
    escalation: "Escalate uncovered customer queues to Regional Operations.",
    description: "Protects customer coverage while allowing flexible start times for hybrid teams.",
    checklist: ["Confirm customer-queue owner", "Record availability exceptions", "Escalate unfilled coverage before 09:00"],
    reviewCount: 0,
    lastReviewedAt: null,
  },
  {
    id: "PROTO-EUR",
    name: "Remote Europe handover",
    code: "EU-R",
    status: "Draft",
    owner: "Engineering Operations",
    audience: "Engineering · Product",
    cadence: "Mon–Fri · 08:00–17:00",
    gracePeriod: "5 minutes",
    escalation: "Route unresolved handovers to the engineering duty lead.",
    description: "Defines a concise daily handover between remote Europe and follow-the-sun teams.",
    checklist: ["Publish the handover note", "Confirm incident owner", "Close or escalate outstanding blockers"],
    reviewCount: 0,
    lastReviewedAt: null,
  },
  {
    id: "PROTO-COV",
    name: "Customer coverage standby",
    code: "COV",
    status: "Active",
    owner: "Customer Experience",
    audience: "Revenue · Customer Success",
    cadence: "Mon–Fri · 10:00–19:00",
    gracePeriod: "10 minutes",
    escalation: "Escalate to the coverage manager if no replacement is assigned.",
    description: "Sets the on-call rhythm and escalation path for high-priority customer coverage.",
    checklist: ["Verify standby contact", "Confirm break coverage", "Escalate missed handoff within 15 minutes"],
    reviewCount: 0,
    lastReviewedAt: null,
  },
];

export function filterShiftProtocols(protocols: ShiftProtocol[], query: string, status: ShiftProtocolStatus | "All") {
  const normalizedQuery = query.trim().toLowerCase();
  return protocols.filter((protocol) => {
    const matchesQuery = !normalizedQuery || [protocol.name, protocol.code, protocol.owner, protocol.audience]
      .some((value) => value.toLowerCase().includes(normalizedQuery));
    return matchesQuery && (status === "All" || protocol.status === status);
  });
}
