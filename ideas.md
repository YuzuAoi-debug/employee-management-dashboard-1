# Employee Management Dashboard — Design Direction

## Three possible directions

### Theme Name: Civic Ledger
Very Brief Intro: A warm, editorial operations dashboard that makes workforce data feel legible and calm. It pairs a paper-like canvas with deep ink navigation and a single energetic coral accent.
Probability: 0.07

### Theme Name: Arctic Control Room
Very Brief Intro: A cool, precision-first command center built from frosted surfaces, electric blue signals, and dense monitoring layouts. It emphasizes fast scanning and high information density.
Probability: 0.03

### Theme Name: Field Notes
Very Brief Intro: A softer people-operations workspace with botanical greens, rounded cards, and tactile notebook details. It communicates care, continuity, and approachable HR administration.
Probability: 0.09

## Chosen approach: Civic Ledger

### Design Movement
Contemporary Swiss editorial design with restrained neo-brutalist utility: strong typographic hierarchy, asymmetric composition, visible information structure, and a tactile paper-inspired surface.

### Core Principles
1. **Scan before reading.** Every page starts with a clear title, a compact context line, and metrics that can be understood in under five seconds.
2. **Operational clarity over decoration.** Surfaces stay quiet; emphasis comes from color, typography, small geometry, and intentional alignment.
3. **Human data needs human cues.** Employee avatars, presence indicators, concise status labels, and microcopy keep the system connected to real people.
4. **One strong accent.** Persimmon marks action, attention, and exceptions without turning the entire interface into a warning state.

### Color Philosophy
The canvas is a warm fog-white rather than pure white, so long sessions feel less clinical. Ink navy anchors navigation and text with authority. Slate-blue provides secondary context for workforce analytics. Persimmon is the ownable signature color for action, exceptions, and active states. Pale mint and butter are reserved for positive and pending workflow signals.

### Layout Paradigm
A persistent, dark left rail governs navigation while the main content reads like an editorial spread: a compact header, an asymmetric KPI band, then a flexible workspace of cards and tables. On smaller screens the rail becomes an off-canvas drawer; tables keep their hierarchy through horizontal scroll instead of collapsing into unreadable stacks.

### Signature Elements
1. A narrow coral rule appears beside important page titles and active navigation.
2. Metric cards use oversized numerals with a small monospaced delta label, creating a finance-ledger rhythm.
3. Tables use quiet row separators and small status capsules rather than heavy boxed cells.

### Interaction Philosophy
Interactions should feel deliberate and reversible. Navigation changes are immediate; menus, drawers, and dialogs use short ease-out transitions. Hover states increase surface contrast and show the next action without shifting layout. Placeholder actions visibly explain that the flow is planned rather than pretending to be complete.

### Animation
Use 180–240ms ease-out transitions for hover, drawers, and dropdowns. Stagger dashboard cards by 45ms on first view. Animate only opacity and transform; never animate table dimensions. Keep focus rings visible, and disable non-essential motion under `prefers-reduced-motion`.

### Typography System
Use **Space Grotesk** for headings and numerals, with **DM Sans** for body copy and UI labels. Headings are compact and slightly tracked-in; body copy stays at 14–15px with comfortable leading. IDs, timestamps, and deltas use **IBM Plex Mono** at 11–12px to distinguish system data from human labels.

### Brand Essence
The operations cockpit for people teams who need every employee signal in one calm, trustworthy place. Personality: **precise, humane, composed**.

### Brand Voice
Headlines are direct and contextual, not promotional. CTAs describe the next operational action. Microcopy is concise, calm, and honest about state.

Example lines:
- “A clear view of the people behind the plan.”
- “Review the exceptions before they become escalations.”

### Wordmark & Logo
The mark is a compact “E” built from three offset ledger bars, with the middle bar shortened to suggest a person in motion. The wordmark uses Space Grotesk Semibold with a deliberate gap between “employee” and “ops” so the identity feels engineered rather than default.

### Signature Brand Color
**Persimmon — `#F06449`**. It is warm enough to feel human, strong enough to direct action, and distinct from the typical HR blue palette.

## Style Decisions

- Use the Civic Ledger visual language across all pages and components.
- Use the coral ledger rule to anchor section headings and active navigation.
- Keep information-dense modules white and quiet against the warm fog canvas.
- Treat `#F06449` as the only primary action accent; use mint and butter only for status semantics.
