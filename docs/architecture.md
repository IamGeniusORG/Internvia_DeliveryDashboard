# System Architecture & Tech Stack

## System Topology
A client-side, local-first Single Page Application (SPA) built with React and Vite. All operational data is seeded from deterministic mock fixtures and persisted locally in browser `localStorage` with schema versioning.

## Exact Tech Stack
- **Build Tool & Runtime:** Vite + React 18+ (JavaScript ES6+)
- **Styling:** Tailwind CSS v3 (mobile-first utility styling) + minimal modular CSS for custom scrollbar/animation polish
- **Icons:** `lucide-react` (tree-shakeable, consistent stroke iconography)
- **Data Visualization:** Lightweight custom responsive SVG/CSS bar chart component (zero heavy charting bloat, instant render, full responsive control)
- **State Management:** React Context API + `useReducer` (predictable unidirectional data flow)
- **Persistence:** Custom versioned storage utility (`internvia_delivery_v1`)
- **Testing & Linting:** ESLint (React Hooks + Refresh plugins) + Vitest for pure business-logic utilities

## Application Architecture & Data Flow
```text
[ Mock Seed Data ] ---> [ Storage Adapter (localStorage v1) ]
                                      |
                                      v
                    [ DashboardContext + useReducer ]
                      |             |             |
                      v             v             v
              [ Orders View ] [ Earnings View ] [ Metrics View ]
                      |             |             |
                      +-------------+-------------+
                                    |
                                    v
                       [ Toast Notification Bus ]
```

* **Single Source of Truth:** `DashboardContext` holds `isOnline`, `orders`, `rejectedCount`, `dailyTargetOrders`, `weeklyEarnings`, and `toasts`.
* **Derived State (Computed via `useMemo`):** Daily payout totals, incentive tier progress, filtered order counts, and KPI percentages are computed deterministically from state rather than duplicated, preventing sync bugs.
* **Persistence Sync:** State mutations inside `DashboardProvider` automatically serialize to `localStorage`. On boot, stored JSON is validated against a schema version; corrupted or outdated payloads gracefully fall back to clean seed data.

## Deployment Choices
* **Development:** Local Vite dev server (`npm run dev`).
* **Production (Target):** Static build (`npm run build`) deployed to Vercel, Netlify, or GitHub Pages with zero backend infrastructure.
