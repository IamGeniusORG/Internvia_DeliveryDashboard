# Execution Roadmap

- [x] **Phase 1: Project Scaffolding, Styling & Data Layer**
  - Initialize Vite React project (`Internvia_DeliveryDashboard`), install `tailwindcss` and `lucide-react`, configure `@/` path alias.
  - Create `src/utils/constants.js`, `src/utils/formatters.js`, `src/utils/calculations.js`, and `src/utils/storage.js`.
  - Author realistic Indian food-delivery seed data in `src/data/mockData.js` (orders, historical weekly earnings, baseline KPIs).

- [x] **Phase 2: Global State Engine & Responsive App Shell**
  - Implement `dashboardReducer.js` (toggle shift, advance order status, reject order, dismiss toast, reset demo data).
  - Build `DashboardContext.jsx` with automatic `localStorage` persistence and `useDashboard.js` hook.
  - Build `AppShell.jsx`, collapsible `Sidebar.jsx`, mobile `BottomNav.jsx`, `TopHeader.jsx`, and `ToastContainer.jsx`.

- [x] **Phase 3: Active Orders Tracker & Lifecycle Controls**
  - Build `OrderStatusStepper.jsx` and `OrderCard.jsx` (pickup, drop-off, distance, fare + tip preview, primary CTA).
  - Build `OrdersView.jsx` with status filter tabs (`All`, `Pending`, `Active`, `Delivered`), offline guard banner, and `EmptyState.jsx`.
  - Wire one-tap status progression (`Pending` -> `Accepted` -> `Picked Up` -> `Delivered`) with instant toast feedback.

- [x] **Phase 4: Daily Earnings & Payout Panel**
  - Build earnings breakdown cards (Total Payout, Base Fare, Tips, Incentive Bonus, Completed Count) synced live with delivered orders.
  - Build `EarningsChart.jsx` supporting a smooth `Daily` (hourly/slot) vs `Weekly` (7-day) toggle with interactive tooltips/values.
  - Build `TripHistoryList.jsx` listing completed deliveries with fare breakdown and timestamps.

- [x] **Phase 5: Performance Metrics Dashboard**
  - Build `ProgressRing.jsx` and `MetricsView.jsx` featuring Customer Rating, On-Time %, Acceptance Rate %, Avg Delivery Time, and Daily Shift Target progress bar.
  - Ensure completing/rejecting orders dynamically reflects in live metrics.

- [x] **Phase 6: QA Audit, Unit Tests & GitHub Polish**
  - Run responsive overflow audit across Mobile (375px / 320px), Tablet (768px), and Desktop (1440px). *(Code-level audit complete; interactive browser visual capture pending user check.)*
  - Verify `localStorage` persistence on hard reload and test the "Reset Demo Data" control. *(Storage validation & reducer reset covered by Vitest; manual browser reload check recommended before submission.)*
  - Add unit tests for `calculations.js`, `dashboardReducer.js`, and `storage.js`, run linter & production build (`npm run build`), and write a portfolio-grade `README.md`.
