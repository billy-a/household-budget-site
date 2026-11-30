# DESIGN.md — Yest Budget

> Single source of truth for visual direction, design tokens, component standards, and web platform policy in this repository. Coding agents should read this file before building or modifying any UI.

- **Last Verified:** `2026-11-30`
- **Archetype / Trade:** Hybrid Mobile-First Utility & SaaS Dashboard · Personal / Household Finance
- **Primary Surface:** Offline-First Static Web Application (`1280×800` desktop & `390×844` phone)
- **Primary User Action:** Check monthly cash-flow health at a glance and record/categorize household entries in seconds

---

## 1. Art Direction & Taste Dials

- **Direction Name:** Quiet Ledger — Adaptive Dual-Mode (Anti-Digital Warmth)
- **3-Word Mood:** Tactile, Calm, Grounded
- **Taste Dials (1–10):**
  - **Design Variance:** `4` *(purposeful asymmetric Bento overview paired with predictable ledger tables and instant muscle memory)*
  - **Motion Intensity:** `2` *(crisp `<160ms` tactile feedback on hover, selection, and native `<dialog>` / popover reveals; zero scroll choreography)*
  - **Visual Density:** `7` *(high scannability and operational clarity that fits cleanly above the `1280×800` desktop fold without crowding `390px` touch targets)*
- **Reference Anchors:**
  - `yest-ui-blueprint` *Mobile-First Utility* (`mobile-utility.md`) — thumb-friendly bottom navigation bar on mobile (`>=44×44px` tap targets), primary `+ Record` action always reachable, complete 6 UI states including offline/recovery.
  - `yest-ui-blueprint` *SaaS Dashboard* (`saas-dashboard.md`) — slim left sidebar rail on desktop, Bento financial hierarchy, isolated destructive actions behind native `<dialog>` confirmations, tabular numeric alignment.
- **Explicit Anti-References:**
  - No pure `#FFFFFF` or `#000000` glaring surfaces.
  - No decorative all-caps eyebrows (`HOUSEHOLD LEDGER`, `MONTHLY BOOK`) or non-sequential numbering.
  - No single-word accent color splits in brand titles or headings.
  - No identical repetitive 4-column card grids repeated mechanically across every screen.
  - No external network fonts, CDN icons, or third-party dependencies (strict zero-network offline contract).

---

## 2. Color System (60-30-10 Architecture)

- **Theme Polarity:** Adaptive Light + Dark (`color-scheme: light dark`, respects OS preference, plus manual Light / Dark / System switcher stored in `localStorage`)
- **Palette Direction:** Anti-Digital Warmth (*Quiet Ledger*)

| Role | Share | Light Token | Dark Token | Usage |
| --- | --- | --- | --- | --- |
| Canvas / Ground | 60% | `--bg-canvas` (`#F3F0E8`) | `--bg-canvas` (`#111412`) | Main workspace backdrop |
| Structural Surface | 30% | `--bg-surface` (`#FAF8F3`) | `--bg-surface` (`#181D1A`) | Primary cards, panels, dialogs |
| Recessed / Rail Surface | — | `--bg-rail` (`#E9E4D9`) | `--bg-rail` (`#141816`) | Sidebar rail, bottom nav, subtle table strips |
| Surface Hover / Subtle | — | `--bg-surface-hover` (`#EFECE3`) | `--bg-surface-hover` (`#212723`) | Row hovers, secondary ghost controls |
| Primary Ink | — | `--ink-primary` (`#1A211D`) | `--ink-primary` (`#EEF1ED`) | Headings, primary figures, body text (`>= 12:1` contrast) |
| Muted Ink | — | `--ink-muted` (`#525D56`) | `--ink-muted` (`#9DA8A1`) | Secondary copy, axis labels, table metadata (`>= 5.5:1` contrast) |
| Border / Hairline | — | `--border-subtle` (`#DCD6C8`) | `--border-subtle` (`#28302B`) | Crisp `1px` card outlines, dividers |
| Strong Border | — | `--border-strong` (`#BEB6A4`) | `--border-strong` (`#3B463F`) | Form input borders, hover boundaries |
| Primary Accent | 10% | `--accent-primary` (`#14533C`) | `--accent-primary` (`#4DB88E`) | Primary CTA (`+ Record`, `Save`), active nav indicator, keyboard focus ring |
| Accent Ink | — | `--accent-ink` (`#FAF8F3`) | `--accent-ink` (`#0B1611`) | Text/icons inside primary accent fills |
| Semantic Status | — | `--status-success` (`#156647`) / `--status-warn` (`#9E6210`) / `--status-error` (`#B4422C`) / `--status-info` (`#1E6270`) | `--status-success` (`#52C795`) / `--status-warn` (`#E6AD49`) / `--status-error` (`#EE7E68`) / `--status-info` (`#62B6C7`) | Positive surplus, budget pace warnings, over-limit & destructive isolation, savings transfers |

---

## 3. Typography System

- **Primary Family:** Zero-Latency Native OS Sans — `"Segoe UI Variable", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif` *(License: OS Native · Zero network bytes)*
- **Secondary / Accent Family:** OS Native Monospace — `ui-monospace, "SFMono-Regular", "Cascadia Mono", Menlo, Consolas, monospace` *(used as an editorial metadata & numeric layer for currency totals, dates, percentages, and bill due days)*
- **Scale & Metrics:**
  - **Page Title (`h1`):** `clamp(1.5rem, 2.2vw, 1.875rem)` (`24px–30px`), weight `500`, tracking `-0.024em`, line-height `1.12`
  - **Hero Metric Figure:** `clamp(1.85rem, 2.8vw, 2.25rem)` (`30px–36px`), weight `500`, tracking `-0.028em`, line-height `1.05`, `tabular-nums`
  - **Section Heading (`h2`):** `0.9375rem` (`15px`), weight `500`, tracking `-0.012em`, line-height `1.25`
  - **Body Copy:** `0.9375rem` (`15px`), weight `400`, line-height `1.5`
  - **Metadata / Numeric Labels:** `0.75rem–0.8125rem` (`12px–13px`), `var(--font-mono)`, `tabular-nums`

---

## 4. Layout, Navigation & Media Rules

- **Navigation Pattern:**
  - **Desktop (`>= 1024px`):** Slim fixed left sidebar rail (`224px`) containing brand mark, 5 primary destinations with crisp inline SVGs, household context, and Light/Dark theme toggle; paired with a clean top utility bar inside the main canvas (Month Selector, quick status summary, primary `+ Record` button).
  - **Tablet & Phone (`<= 1023px`, verified down to `390px`):** Compact sticky top bar (brand mark, month selector, theme toggle, `+ Record`) + **fixed thumb-friendly bottom navigation bar** with 5 evenly distributed `>= 44×44px` tap targets and `env(safe-area-inset-bottom)` padding.
- **First-Screen Layout (`workspace-overview`):**
  - Asymmetric Bento financial overview: featured **Cash Flow Position** card (2-column hero block with available cash, safe daily pace, and income/expense/savings breakdown strip) paired alongside key secondary metrics, followed by 2-column SVG analytics and asymmetric activity + bills/goals footer row. Fits cleanly within `1280×800` desktop and surfaces hero position immediately on `390×844` phone.
- **Grid Rhythm:**
  - Equal inline page gutters (`clamp(1rem, 2.5vw, 1.75rem)`), max workspace width `1160px`, CSS Container Queries (`container-type: inline-size`) on reusable panels and envelope cards so widgets adapt to their container width cleanly across `1440px`, `1280px`, `1024px`, `768px`, and `390px`.
- **Media Policy:**
  - Pure HTML UI fragments, theme-aware inline SVG data visualizations (donut, 6-month cash flow bars, end-of-month runway), and crisp `1.75px`-stroke inline SVG icons. Zero WebGL, zero external images, zero network calls.

---

## 5. Component & Interactive State Standards

Every interactive screen and form supports all **6 UI states**:
- **`default`** — Clear tonal hierarchy, aligned `tabular-nums`, single `10%` accent primary CTA per screen.
- **`loading`** — Dimension-matched subtle skeleton shimmer / route-transition indicator (`aria-busy="true"`) with zero CLS jump.
- **`empty`** — Contextual explanation of why a ledger, bill schedule, or goal list is empty paired with a single direct action button (e.g., *Record First Entry*, *Reset Filters*, *Restore Sample Data*).
- **`error`** — Explicit inline validation & import error banners (`role="alert"`) with plain-language recovery guidance that **never wipes valid user input**.
- **`success`** — Non-blocking live status toast (`role="status"`) with inline **Undo** recovery for accidental deletions or bill toggles.
- **`disabled / recovery`** — Clear disabled field states (e.g., Category disabled when Entry Type is Income/Savings) and strict **isolation of destructive actions** (`Clear All`, `Delete Entry`, `Remove Bill`, `Remove Goal`) via a native `<dialog>` confirmation modal.

---

## 6. Browser Support & Modern Web Policy

- **Baseline Target:** **Baseline Widely Available** (Chromium, Safari, Firefox)
- **Native Platform Features Used:**
  - Native `<dialog>` (`showModal()`, `::backdrop`, Escape/backdrop dismiss) for Quick Record entry modal and destructive action confirmations.
  - Native `<details>` / `<summary>` and HTML Popover API (`popover`, `popovertarget`) for the Ledger's secondary Data & Backup menu (`Export CSV`, `Backup JSON`, `Import JSON`, `Sample Data`, isolated `Clear All`).
  - CSS Container Queries (`@container`) for adaptive chart legends, budget envelope rows, and goal cards.
  - CSS `:has()` for state-aware input validation styling, active filter strip cues, and editing row highlights.
  - `@starting-style` + `transition-behavior: allow-discrete` as progressive enhancement for smooth native `<dialog>` and popover entry transitions.
- **Performance & Accessibility:**
  - Strict `@media (prefers-reduced-motion: reduce)` override collapses all transitions/animations.
  - WCAG AA (`>= 4.5:1` normal text, `>= 3:1` large text, borders, icons, and `:focus-visible` rings) verified in both Light and Dark themes.
  - All hover/tap transitions `<= 160ms` to protect INP; zero `backdrop-filter: blur()` over scrolling lists.

---

## 7. Project Anti-Slop Guardrails

- No purple-pink AI glow gradients or frosted glassmorphism overlays.
- No identical 3-column icon-title-paragraph feature cards.
- No decorative all-caps eyebrows (`HOUSEHOLD LEDGER`, `MONTHLY BOOK`) or non-sequential numbering (`01 / 02`).
- No single accent-colored word splits inside brand titles or headlines (`Yest Budget` stays typographically unified).
- No hardcoded hex values inside view templates or SVG charts—all surface, ink, gridline, and semantic colors resolve through `tokens.css`.
- No unconfirmed destructive actions (`Clear All`, `Delete`, `Remove`).

---

## 8. Research & Decision Log

| Date | Source / Benchmark | Key Takeaway Applied |
| --- | --- | --- |
| `2026-11-30` | `yest-ui-blueprint/references/archetypes/mobile-utility.md` | Replaced cramped stacked mobile topbar nav with a fixed thumb-friendly bottom tab bar (`>= 44×44px` tap targets) and made `+ Record` reachable from every screen via native `<dialog>`. |
| `2026-11-30` | `yest-ui-blueprint/references/archetypes/saas-dashboard.md` | Adopted slim desktop left sidebar rail, Bento financial overview, and isolated destructive actions behind native `<dialog>` confirmations. |
| `2026-11-30` | `yest-ui-blueprint/references/color-directions.md` | Replaced pure `#FFFFFF` card glare and light-only CSS with Quiet Ledger (*Anti-Digital Warmth*) 60-30-10 semantic tokens in Adaptive Light + Dark mode. |
| `2026-11-30` | `yest-ui-blueprint/references/typography.md` | Shifted display/KPI weights from heavy `700–800` to disciplined `500` with tight negative tracking (`-0.024em`) and native `ui-monospace` tabular numeric metadata. |
| `2026-11-30` | `yest-ui-blueprint/references/modern-web-standards.md` | Adopted native `<dialog>`, `<details>` utility menu, CSS Container Queries (`@container`), `:has()`, `@starting-style`, and `prefers-reduced-motion`. |
