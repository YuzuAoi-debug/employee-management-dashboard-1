# Workflow and filter QA notes

The desktop directory pass shows the new Filters control aligned with the search field, active-result count, and existing employee table. The action rail now exposes Transfer employee and Promote employee as primary operational actions rather than placeholder toasts. The new dialogs are designed to select an employee, capture the destination or promotion details, effective date, and an auditable rationale.

The mobile pass at 390px keeps the filter control full width below search, retains the table’s horizontal data integrity, and wraps the action rail buttons without clipping. The dialog uses a narrow single-column form at mobile widths and a two-column form at desktop widths. Multi-criteria filters cover department, status, work mode, location, pay grade, plus the existing broad search across name, ID, team, role, and grade. Active filter chips and Clear all keep the current result set legible.

Validation completed: `pnpm check` and `pnpm build` pass. The build emits only the existing chunk-size advisory from the scaffold bundle.
