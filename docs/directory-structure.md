# Recommended frontend directory structure

```text
client/
  src/
    components/
      BrandMark.tsx
      EmployeeDrawer.tsx
      EmployeeTable.tsx
      MetricCard.tsx
      Sidebar.tsx
      StatusPill.tsx
      TopNav.tsx
      ui/                # shadcn/ui primitives from the scaffold
    data/
      dashboard.ts       # typed fixtures and workbook field vocabulary
    hooks/               # future query/state hooks
    lib/
      api-client.ts      # replaceable FastAPI/Flask boundary
    pages/
      Dashboard.tsx      # current app/page.tsx-compatible page boundary
    contexts/
    App.tsx
    index.css
    main.tsx
docs/
  directory-structure.md
  workbook-mapping.md
ideas.md
```

The current supported scaffold is React 19 + Vite + Tailwind 4 with Wouter-ready routing. The components intentionally keep page, domain data, and API boundary separate so the same structure can move into a Next.js `app/` router with minimal change.
