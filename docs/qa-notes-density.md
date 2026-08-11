# Density toggle QA notes

The employee directory now exposes a shared Comfortable / Compact control beside Filters. The approval queue repeats the same control beside its pending-review indicator, and both controls stay synchronized because they use the same persisted `employee-ops-density` preference.

Comfortable mode preserves the existing breathing room and shows five employee records per page. Compact mode reduces table row and pagination padding, tightens approval cards and queue gaps, and increases the employee page size by two records without changing the record contract or action affordances. The density toggle is icon-first on narrow screens with accessible labels preserved for assistive technology.

The desktop pass keeps the controls aligned with the employee list and approval queue. The mobile pass stacks the controls without clipping, preserves horizontal data-table overflow, and keeps approval cards readable. `pnpm check` and `pnpm build` pass; the only build output is the existing bundle-size advisory.
