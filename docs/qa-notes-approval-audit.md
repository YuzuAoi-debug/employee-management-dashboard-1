# Approval workflow and audit trail QA notes

The desktop Employee Status Management pass shows the new approval queue below the employee directory. It presents All, Pending, Approved, and Rejected tabs with counts, clear request cards, request metadata, and approve/reject actions for pending items. Approved and rejected requests remain visible as a decision history instead of disappearing from the workspace.

The mobile pass at 390px keeps the status tabs horizontally scrollable, stacks request cards into a readable single-column queue, and preserves the action buttons without clipping. The queue remains visually distinct from the employee register while retaining the established Civic Ledger palette and coral rule.

Employee profiles now include a Promotion & transfer history timeline. Each event shows the movement type, decision status, date, actor, detail, and decision metadata when available. New submissions add pending events; approval or rejection updates the matching event, and approved decisions update the employee’s department/location/work mode or role/pay grade.

Validation completed: `pnpm check` and `pnpm build` pass. The build emits only the scaffold’s existing chunk-size advisory.
