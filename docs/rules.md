# Codebase Guardrails & Rules

## Coding Conventions
- **Modern React & ES6+:** Functional components only. Use arrow functions, destructuring, and `const` by default. Avoid class components.
- **Single Responsibility:** Keep components focused and under ~180 lines. Extract repeated card shells, badges, and progress bars into `src/components/ui/`.
- **Pure Business Logic:** Keep calculations (payout totals, incentive tiers, status transitions, KPI math, currency/time formatting) in pure functions inside `src/utils/`—never bury math inside JSX.
- **No Magic Strings:** Centralize order statuses, filter keys, incentive thresholds, and storage keys in `src/utils/constants.js`.
- **Clean Imports:** Use consistent relative paths or Vite `@/` path aliases configured in `vite.config.js`.

## Enhanced Directory Structure
```text
Internvia_DeliveryDashboard/
├── public/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.jsx          # Responsive wrapper (Desktop Sidebar + Mobile BottomNav)
│   │   │   ├── Sidebar.jsx           # Collapsible desktop/tablet navigation
│   │   │   ├── BottomNav.jsx         # Thumb-friendly mobile navigation
│   │   │   └── TopHeader.jsx         # Page title, shift status toggle, demo reset
│   │   ├── orders/
│   │   │   ├── OrdersView.jsx        # Filter bar, offline banner, order grid/list
│   │   │   ├── OrderCard.jsx         # Pickup, drop-off, payout, status action CTA
│   │   │   └── OrderStatusStepper.jsx# Visual 4-stage progress indicator
│   │   ├── earnings/
│   │   │   ├── EarningsView.jsx      # Summary grid, chart toggle, trip history
│   │   │   ├── EarningsChart.jsx     # Responsive Daily/Weekly SVG bar chart
│   │   │   └── TripHistoryList.jsx   # Completed deliveries breakdown
│   │   ├── metrics/
│   │   │   ├── MetricsView.jsx       # KPI cards, shift targets, partner badges
│   │   │   └── ProgressRing.jsx      # Lightweight SVG radial progress indicator
│   │   └── ui/
│   │       ├── StatCard.jsx          # Reusable KPI/summary card
│   │       ├── StatusBadge.jsx       # Color-coded pill badges
│   │       ├── EmptyState.jsx        # Graceful empty view with optional CTA
│   │       └── ToastContainer.jsx    # Auto-dismissing feedback toasts
│   ├── context/
│   │   ├── DashboardContext.jsx      # Global provider & persistence sync
│   │   └── dashboardReducer.js       # Pure state transition reducer
│   ├── data/
│   │   └── mockData.js               # Deterministic Zomato-inspired seed orders & stats
│   ├── hooks/
│   │   └── useDashboard.js           # Safe context consumer hook
│   ├── utils/
│   │   ├── constants.js              # Status enums, incentive tiers, storage keys
│   │   ├── calculations.js           # Payout, KPI, and incentive pure helpers
│   │   ├── formatters.js             # Currency (INR ₹), distance, duration formatters
│   │   └── storage.js                # Safe localStorage read/write with fallback
│   ├── test/
│   │   ├── calculations.test.js      # Unit tests for earnings, incentives & KPIs
│   │   └── dashboardReducer.test.js  # Unit tests for state transitions & edge cases
│   ├── App.jsx                       # Root view router (tab state) + provider
│   ├── main.jsx                      # React entry point
│   └── index.css                     # Tailwind directives + base tokens
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
└── README.md
```

## UI, Responsiveness & Accessibility Rules
- **Mobile-First Breakpoints:** Build for `320px` / `360px` screens first, then scale up with `sm:`, `md:`, and `lg:`.
- **Zero Horizontal Overflow:** Root container must never trigger horizontal scroll (`overflow-x-hidden` on shell, `min-w-0` on flex/grid children, `truncate` on long restaurant/address names).
- **Touch Targets:** All mobile action buttons and nav tabs must be at least `44px x 44px` (`min-h-[44px]`).
- **Accessibility:** Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`), keyboard-focusable buttons (`focus-visible:ring-2`), and `aria-label` on icon-only controls (e.g., sidebar collapse toggle).

## Quality & Review Readiness
- Zero console warnings/errors, zero leftover `console.log` statements, and zero unused variables (`npm run lint` must pass cleanly).
- Every `localStorage` read/write must be wrapped in `try/catch` to handle private browsing/quota errors.
- Include Vitest unit tests covering `dashboardReducer.js` state transitions and `calculations.js` earnings/incentive math.
