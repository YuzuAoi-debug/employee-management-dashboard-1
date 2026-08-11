# Visual QA Notes

The desktop pass at 1440px shows the intended Civic Ledger composition: a persistent ink navigation rail, wide operational hero, four metric cards, an asymmetric analytics band, and a directory-plus-activity lower workspace. The refined brand lockup reads **Employee Ops**, the offset-ledger mark is visible, and the coral rule repeats across navigation, hero context, KPI cards, and section headers.

The mobile pass at 390px shows the navigation collapsing to an off-canvas menu trigger, the hero remaining readable, metrics wrapping to two columns, analytics stacking vertically, and the employee table retaining horizontal-scroll behavior rather than collapsing its fields into unreadable cards.

The employee directory now has a dedicated animated skeleton table for the fetch window and an empty-state illustration for both zero search results and an empty API response. The no-results state offers a clear-search action; the empty workspace state offers an add-employee action. The skeleton animation respects the existing reduced-motion media query.

Validation completed: `pnpm check` and `pnpm build` both pass. Vite reports only the standard chunk-size advisory from the scaffold bundle.
