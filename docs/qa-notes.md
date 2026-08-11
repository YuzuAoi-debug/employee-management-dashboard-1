# Visual QA Notes

The desktop route pass covers `/`, `/employees`, `/attendance`, and `/payroll`. The shared ink rail and top breadcrumb stay consistent while the active workbook section receives the coral rule and highlighted state. The employee directory presents sortable columns, pagination, status pills, edit actions, and profile-row affordances. Attendance presents Daily Log with its KPI strip and sortable log table; Payroll presents its own workbook subtab strip and contextual workspace.

The mobile pass covers `/employees` and `/attendance` at 390px. Headers stack cleanly, action buttons become full-width where needed, workbook subtabs remain horizontally scrollable, KPI cards stack, and data tables preserve record readability with horizontal overflow instead of collapsing fields into ambiguous cards. This keeps the workbook fields intact on small screens.

The new route architecture uses short URL paths (`/employees`, `/attendance`, `/payroll`, `/claims`, `/performance`, `/recruitment`, `/messages`, `/settings`) while keeping the visible labels faithful to the workbook. Employee records stay shared between the overview and directory; directory create/edit changes update the shared in-memory register, and the existing employee drawer still opens from table rows.

Validation completed: `pnpm check` and `pnpm build` both pass. The build emits only the scaffold's existing chunk-size advisory.
