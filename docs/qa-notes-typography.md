# Approval queue typography QA notes

The approval queue now uses the shared Employee Ops typography roles consistently: Space Grotesk for the main queue title and employee names, DM Sans for explanatory copy and action controls, and IBM Plex Mono for eyebrow labels, request IDs, dates, tab labels, counts, and decision metadata. Status pills explicitly inherit the interface sans role so their text matches the rest of the workspace.

The desktop pass keeps the queue visually aligned with the directory table and profile handoff cards. The mobile pass maintains readable request cards, horizontally scrollable status tabs, and consistent action-label sizing without introducing a second font treatment.

Validation completed: `pnpm check` and `pnpm build` pass. The build emits only the scaffold’s existing chunk-size advisory.
