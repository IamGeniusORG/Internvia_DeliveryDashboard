# Memory Ledger

## Current Status
- **Project:** **Internvia_DeliveryDashboard** (`crave ✦` Customer Storefront + `Chef Studio` Kitchen Console + `FleetPulse` Dark Stitch Rider Cockpit)
- **Standalone Git Repo:** `Internvia_DeliveryDashboard/.git` (no root monorepo, no stubs for Projects 2 or 3).
- **Architecture:** Clean, zero-backend, local-first SPA — **no Supabase, no Node server, no `.env` keys required!**
  - **Live Cross-Tab Sync:** `localStorage` persistence (`internvia_delivery_v1`, `internvia_cart_v1`, `internvia_user_v1`, `internvia_favorites_v1`, `internvia_chef_menu_v1`, `internvia_chef_payout_v1`, `internvia_live_gps_v1`) + `BroadcastChannel('internvia_realtime_v1')` syncing Customer ↔ Chef Studio ↔ Rider tabs instantaneously in real time.
  - **Real Interactive Maps, Routing & GPS:** Leaflet + free OpenStreetMap tiles (CSS dark-inverted) + Esri Satellite + OSRM turn-by-turn road routing over real Kolkata coordinates (`src/utils/geo.js`, `src/utils/routing.js`), full-screen portal map modal, and tap-to-locate browser GPS with Nominatim reverse geocoding (`LocationTrigger.jsx`).
  - **Stitch Dark Rider Cockpit:** Exact `fp-*` design tokens (`#0B0D12` canvas, `#07080C` rail, `#13161F` cards, `#242936` hairlines, `#E23744` crimson, `#10B981` emerald, `#F59E0B` amber) across Orders, Earnings, and Metrics.
  - **Rich Local Photography & Share Card:** 26 local images in `public/images/` (22 dishes + 3 hero scenes + `share-preview.jpg`), 15 unique restaurants, per-dish thumbnails inside `MenuDrawer`, custom `favicon.svg`, dynamic `document.title`, Open Graph / Twitter meta tags, and `ShareCardModal`.

## Deployment & Routing Verification
- **Routing:** State-driven SPA (`appMode` and `activeTab` in `DashboardContext`, no `react-router-dom` / `BrowserRouter` / `history.pushState` in `src/`).
- **Vercel SPA Rewrite:** Root `vercel.json` is already present with `rewrites: [{ "source": "/(.*)", "destination": "/index.html" }]` to future-proof SPA refreshes and deep links. On Vercel, built static assets in `dist/` (`assets/*`, `images/*`, `favicon.svg`) are served directly before `rewrites` apply, so `public/` images remain unaffected.

## FleetPulse Focus Reset & Phase Progress
- **Scope Lock (2026-12-26):** Strictly focused on the official Internvia Step 1 brief (`FleetPulse` Delivery Partner Dashboard: Orders, Earnings, Metrics, mobile-responsive). `crave` and `Chef Studio` are frozen (existing sync & header switcher kept intact).
- **[x] Phase 1 — Pure State Machine, Derived Selectors, Audit Timeline & `useConfirmTap`:**
  - Created `src/shared/orderWorkflow.js` (`ORDER_TRANSITIONS`, `canAdvanceOrder`, `canSkipOrder`, `createTimelineEntry`, `normalizeOrderRecord`, `getPendingCountdownSecs`, `runOptimisticAction`).
  - Created `src/hooks/useConfirmTap.js` (2-tap destructive-action guard with 3s auto-disarm).
  - Updated `mockData.js`, `storage.js`, `dashboardReducer.js`, `DashboardContext.jsx`, and `calculations.js`: fixed dropped `paymentMethod` in `placeCustomerOrder`, added COD auto-`paid` flip on `Delivered`, audit `timeline` entries on every move/rating, `shiftStartedAt`, and derived `cashCollected` / `digitalCollected` / `deltaVsYesterdayPct` / `feedbackSummary`.
  - Removed 3 zero-reference dead files (`OrderCard.jsx`, `StatCard.jsx`, `StatusBadge.jsx`).
  - Added `src/test/orderWorkflow.test.js` (7 tests) → **8/8 files, 32/32 tests passing**.
- **[x] Phase 2 — `Orders` Console Polish:**
  - Created `src/components/orders/OrderTimeline.jsx` (per-order audit history log with actor, role dot, timestamp).
  - Updated `OrderInspector.jsx`: added mobile-visible `tel:` Call link & Open in Maps link (`min-h-[44px]`), COD cash-collection banner (`COD Due` → `Paid`), 2-tap `useConfirmTap` guard on `Skip`, `canAdvanceOrder` guard, and embedded `<OrderTimeline />`.
  - Updated `OrdersView.jsx`: live ticking countdown ring powered by `getPendingCountdownSecs`, `Active Trips` / `Incoming Requests` grouping labels, `Cash` / `Paid` payment badges, and compact `Completed` receipt strips with sticky mobile tab bar.
  - Updated `RouteMap.jsx`: automatic dark animated SVG route preview fallback when offline or OSM tiles fail.
  - Updated `TopHeader.jsx`: separated mobile 3-way switcher onto a clean `grid-cols-3` row below `sm:` to prevent `360px` header crowding, and added 2-tap `useConfirmTap` guard on Reset Demo Data.
- **[x] Phase 3 — `Earnings` & `Metrics` Tabs Polish:**
  - Updated `EarningsView.jsx`: live derived delta vs. yesterday from `weeklyEarnings`, `grid-cols-2 sm:grid-cols-4` hero breakdown adding `Cash / Digital` collected split with trip counts.
  - Updated `TripHistoryList.jsx`: added `All / Cash / Digital` filter pills with counts, payment badges on each receipt strip, and filter-specific empty states.
  - Updated `EarningsChart.jsx`: tightened `360px` gaps, Y-axis font sizing, and daily slot labels.
  - Updated `MetricsView.jsx`: added live online shift duration badge, replaced static feedback chips with derived `metrics.feedbackSummary` chips, and added a 2-tap guarded **Reset Demo Data** card for reviewers.
- **[x] Phase 4 — Mobile QA Sweep, Reduced Motion, Tests & Docs:**
  - Added `@media (prefers-reduced-motion: reduce)` CSS rules in `src/index.css` covering `.animate-live-dot`, `.animate-toast-in`, `.animate-pulse`, `.animate-ping`, `.text-luxury-shimmer`, and `scroll-behavior`.
  - Fixed mobile sticky tab bar offset in `OrdersView.jsx` (`top-[138px]` → `top-[152px]`) to clear the 3-row mobile `TopHeader` cleanly.
  - Added legacy `localStorage` backfill test in `src/test/storage.test.js` → **8/8 files, 33/33 tests passing**.
  - Updated `README.md` with FleetPulse-first overview, reviewer walkthrough, and mobile check instructions.
- **[x] Unified Dark/Light Theme Sync (All 4 Platforms):**
  - Replaced brittle `.dark .theme-page` and `:root:not(.dark) .theme-chef` `!important` overrides in `src/index.css` with explicit Tailwind `dark:` classes and semantic `fp-*` tokens across `LandingView.jsx`, `StorefrontView.jsx`, `ExploreFooter.jsx`, `ChefView.jsx`, `CartDrawer.jsx`, `LiveOrderTracker.jsx`, `MenuDrawer.jsx`, `ProfileDrawer.jsx`, `FilterModal.jsx`, `AuthModal.jsx`, `RiderPicker.jsx`, `LocationTrigger.jsx`, `ThemeToggle.jsx`, `OrdersView.jsx`, `OrderInspector.jsx`, `MetricsView.jsx`, `AppShell.jsx`, and `App.jsx`.
  - Fixed all hardcoded pastel light bands/cards (`from-rose-50/80 ... to-white`, `craveverse` pastel ecosystem cards, phone mockup card, white icon wells, and `LiveOrderTracker` nested dark box) plus FleetPulse Light Mode selected cards (`OrdersView`, `OrderInspector`, `MetricsView`) and theme-aware `ToastContainer`.
- **[x] Hero Sticky Header & ThemeToggle Contrast/Sync Fix:**
  - Fixed invisible Moon icon inside `ThemeToggle` (`variant="hero"`) over the dark hero glass pill (`text-white drop-shadow` on `bg-black/45` instead of `text-slate-700`).
  - Wrapped `applyDomTheme()` in `flushSync` inside `document.startViewTransition` (`DashboardContext.jsx`) so the Sun/Moon icon morph and DOM `.dark` class update in the exact same snapshot frame.
  - Changed `body` and `LandingView` `#top` wrapper from `overflow-x-hidden` to `overflow-x-clip`, moved `overflow-hidden` to an inner hero background layer, and converted the Landing hero `<header>` (`Locate me`, `ThemeToggle`, `Share`, `Order Food`, `Chef Studio`, `Rider Portal`) to `sticky top-0` inside a travel track ending right above the `Scroll down` button (with frosted backdrop appearing on scroll).
- **[x] Theme Toggle Live Root-Cause Fix (Stale Tailwind PostCSS Cache):**
  - Diagnosed live `http://localhost:5173/src/index.css` still serving `@media (prefers-color-scheme: dark)` (`IS_DARK_COUNT=0`) because the Vite dev server had started *before* `darkMode: 'class'` was added to `tailwind.config.js`.
  - Restarted Vite fresh (`task-1169`), replaced hardcoded `bg-[#0B0D12] text-slate-900` on `<body>` in `index.html` with `bg-fp-surface text-fp-text`.
  - Defaulted every fresh load on the Landing Page to **Dark Mode** (`useState('dark')` + `<html lang="en" class="dark">`), removing saved-theme hydration from `localStorage` so prior Light Mode toggles never hijack fresh page loads; toggling Dark/Light still works smoothly across all 4 portals during the session.
- **[x] Multi-Cuisine Expansion & 5 New Editorial Food Photos:**
  - Generated 5 new 4:3 editorial photos copied into `public/images/`: `dish-jp-ramen.jpg`, `dish-jp-tempura.jpg`, `dish-dosa.jpg`, `dish-dimsum.jpg`, and `dish-mutton-biryani.jpg` (`Artisan Bakery`, `Korean`, `Mexican`, and `Thai` hit transient HTTP 503 and were not retried per policy).
  - Expanded `src/data/restaurants.js` from 15 → **36 restaurants** (**121 menu items**, **28 cuisines**, **0 missing images**): every single pill in `"Popular cuisines near me"` now has **≥3 open restaurants** in Delivery, **≥1** in Dining Out (`Burger` fixed from 0→2), and **≥1** in Nightlife (`OPEN_LT_3=0`, `DINING_EQ_0=0`, `NIGHTLIFE_EQ_0=0`); added `Ramen`, `Tempura`, `Dosa`, and `Dim Sum` to `INSPIRATION_DISHES`, added 4 brands to `TOP_BRANDS`, and updated `src/utils/orderMedia.js`.
- **[x] Sticky Sidebar & Headers Fix Across All Portals:**
  - Replaced `overflow-x-hidden` with `overflow-x-clip` on `AppShell.jsx`, `ChefView.jsx`, and `StorefrontView.jsx` so `position: sticky` on `Sidebar.jsx`, `TopHeader.jsx`, `OrderInspector`, and portal headers stays locked cleanly while content scrolls independently (and added `md:self-start md:overflow-y-auto` on `Sidebar.jsx`).

- **[x] Connected Multi-Role Ember Workflow Upgrade:**
  - Upgraded `src/shared/orderWorkflow.js` with 6 roles (`customer`, `call_center`/Nadia, `packer`/Leo, `warehouse`/Sam, `delivery`/Tanmay + Marco/Kabir/Riya, `admin`), 7 stages (`placed → confirmed → packed → assigned → picked_up → delivered / cancelled`), `WORKFLOW_MOVES` guard table, `getAllowedMoves`, `canExecuteMove`, `canEditOrderContact`, `getRiderLoadList` (least-busy-first), `classifyQueueGroup` (3-group queue), `computeOrderEtaMins`, and `mergeOrderDiffs`.
  - Wired `OrdersView.jsx` with the Live Team Role Switcher strip (live `Needs You` count badges), 3-group queue (`Needs You` oldest-first / `Waiting on Others` / `Completed 24h`), `RiderPicker.jsx` (least-busy-first assignment modal), and `OrderInspector.jsx` (6-stage pipeline, inline Call Center contact editor locked after `packed`, Packer `X / Y` item checklist, assigned Rider card, role-accurate buttons, 2-tap Cancel, COD settlement, `OrderTimeline`).
  - Connected `ChefView.jsx` (`Open Tonight` / `Kitchen Closed` switch blocking `crave` checkout live + stage-aware ticket handoff) and `StorefrontView.jsx` / `CartDrawer.jsx` / `LiveOrderTracker.jsx` (Notification Bell diff inbox, Kitchen Closed banner, free-delivery progress bar, idempotency key dedupe, 5-step customer tracker, courier card with `tel:`, and **Rate & Tip** updating Rider earnings live!).
  - Verified with **8/8 files, 34/34 tests passing**, **0 ESLint errors/warnings**, and clean Vite build.

## Latest Simplification
- Removed unnecessary `server/`, `supabase/`, `src/lib/`, `src/services/`, `.env.example`, `@supabase/supabase-js`, and `socket.io-client` to keep Step 1 lightweight, zero-config, and review-ready.

## Differentiator Upgrade — Phase Progress (Dexie.js + Decision Engines)
- **[x] Phase 1 — Dexie.js Database, Seed Data & Pure Domain Engines:**
  - Installed `dexie`, `dexie-react-hooks`, and devDep `fake-indexeddb`.
  - Created `src/db/fleetDb.js` (`FleetPulseDB` with 7 stores: `ingredients`, `recipes`, `stock_ledger`, `stock_reservations`, `outbox`, `wait_logs`, `settings`) + idempotent `seedFleetDbIfEmpty()` (14 raw ingredients with `Burger Bun` intentionally low at 4 pcs, BOM recipes covering all 121 dishes, historical ledger entries, 4 wait logs, default rider settings).
  - Created pure zero-React domain engines: `src/domain/zones.js`, `src/domain/profit.js`, `src/domain/inventory.js`, `src/domain/cod.js`, `src/domain/waitRisk.js`, `src/domain/heatmap.js`.
  - Created atomic transactional helpers in `src/domain/inventoryTransactions.js` (`reserveOrderStock`, `commitOrderStock`, `releaseOrderStock`, `restockIngredient`, `logSpoilage`, `drainIngredientToZero`, `resetDemoDatabase`).
  - Added 6 Vitest test suites (`profit.test.js`, `inventory.test.js`, `cod.test.js`, `waitRisk.test.js`, `heatmap.test.js`, `inventoryTransactions.test.js` using real IndexedDB via `fake-indexeddb`).
- **[x] Phase 2 — FleetPulse Decision Engine (`Orders` & `Earnings` Tabs):**
  - Wired Dexie `useLiveQuery` (`settings`, `ingredients`, `recipes`, `wait_logs`) and `seedFleetDbIfEmpty()` inside `DashboardContext.jsx`, added `MARK_ARRIVED_AT_PICKUP` and `DEPOSIT_COD_CASH` reducer actions (plus `codDepositedAmount` persistence in `storage.js`), and logged pickup wait durations into `db.wait_logs` on `PICKED_UP`.
  - Created `RiderSettingsModal.jsx` (Bike Mileage slider, Petrol Price, Wear/km, Target ₹/hr, COD Float Cap, and 1-tap Heading Home / Return Zone selector) and `CodChangeCalculator.jsx` (Quick Bill Tender Chips `Exact`, `₹200`, `₹500`, `₹1,000`, `₹2,000` + custom input).
  - Upgraded `OrdersView.jsx` with the Decision Controls Bar, live True Profit / `₹/hr` / fuel burn / `Accept`·`Borderline`·`Skip` pills + `Homeward`/`Dead-End` badges, and live `Wait Risk` pills powered by un-packed tickets + Dexie stock risk.
  - Upgraded `OrderInspector.jsx` with the full True Profit breakdown grid, live ticking Unpaid Kitchen-Wait Stopwatch (`Arrived at Pickup`, emerald/amber/crimson alerts), COD Float Cap breach warning, and embedded `CodChangeCalculator`.
  - Upgraded `EarningsView.jsx` with Gross vs. Est. Fuel & Wear vs. Net Take-Home profit breakdown and the COD Cash Drawer card with a 2-tap guarded `Deposit Cash` action.
- **[x] Phase 3 — Offline-First Outbox, Demand Heatmap & Slowest Kitchens:**
  - Created `src/domain/outbox.js` (`enqueueOutboxOp`, `simulateOutboxConflict`, `replayOutboxQueue`, `clearResolvedOutboxOps`) for FIFO IndexedDB replay with non-blocking conflict isolation.
  - Created `src/components/orders/OutboxDrawer.jsx` and `src/components/orders/ZoneHeatmapModal.jsx`.
  - Extended `src/domain/waitRisk.js` with `aggregateSlowestKitchens(waitLogs)` (avg/max/pickups/severity, sorted descending).
  - Wired `outboxOps`, `queuedOutboxCount`, `demandZones`, `slowestKitchens`, offline action queueing, and replay/conflict actions into `DashboardContext.jsx`, `TopHeader.jsx`, `OrdersView.jsx`, and `MetricsView.jsx`.
  - Added `src/test/outbox.test.js` (4 tests using `fake-indexeddb`) and extended `src/test/waitRisk.test.js` (+2 tests for `aggregateSlowestKitchens`).
  - Verified: `npm test` → **15/15 files, 57/57 tests passed**; `npm run lint` → **0 errors, 0 warnings**; `npm run build` → succeeded (`index-7J8TUZcC.js` 971.76 kB, `index-Br4Joxn_.css` 120.66 kB). Committed & pushed as `7534488`.
- **[x] Phase 4 — Chef Studio Recipe Inventory, Atomic Lifecycle Wiring, Live Auto-86 & Docs:**
  - Created `src/components/chef/InventoryPanel.jsx` (health/Auto-86 summary strip, ingredient stock cards with Available/Reserved bars, Burn-Rate Stockout ETA, affected dish chips, `+Restock`, `-Spoil`, 2-tap guarded `Drain` to 0, 2-tap `Reset Demo Data`, and filterable append-only `stock_ledger` audit feed).
  - Updated `src/context/DashboardContext.jsx`: subscribed `stockLedger` via `useLiveQuery`, added `restockItem`/`logItemSpoilage`/`drainItemToZero`, computed live `maxServings`/`isAuto86`/`auto86Reason` across all 121 dishes inside `restaurants` memo, included `dishId` in `lineItems`, and wired atomic `reserveOrderStock` (`placeCustomerOrder` async + `InsufficientStockError`), `commitOrderStock` (`PACKED`/`PICKED_UP`), and `releaseOrderStock` (`CANCELLED`/`REJECT_ORDER`).
  - Updated `src/components/chef/ChefView.jsx` (added `Inventory` tab with low-stock alert badge, rendered `<InventoryPanel />`, added `Auto-86` / `X left` badges on **My Food Menu** linking straight to Inventory restock).
  - Updated `src/components/storefront/MenuDrawer.jsx` (`Auto-86: Out of ...` & `Only X left` badges, disabled add/stepper cap) and `src/components/storefront/CartDrawer.jsx` (`async` submit with `isSubmitting` guard and inline `InsufficientStockError` alert banner preserving cart).
  - Added `src/test/auto86.test.js` (3 IndexedDB integration tests: catalog-wide `Burger Bun` Auto-86 propagation + restock recovery, competing last-unit race rollback, and balanced ledger double-commit guard).
  - Updated `README.md` with full FleetPulse differentiator overview, Dexie.js 7-store architecture diagram, and 60-second interactive reviewer walkthrough.
  - Verified: `npm test` → **16/16 files, 60/60 tests passed**; `npm run lint` → **0 errors, 0 warnings**; `npm run build` → succeeded (`index-DmLGgggi.js` 996.95 kB, `index-sAP9tQPN.css` 122.39 kB); `CONSOLE_LOG_HITS=0`; `OVERFLOW_X_HIDDEN_HITS=0`.
- **[x] Final Sprint — Mobile-First Refinement, Installable PWA, Social Links, GitHub Star & QA Sweep:**
  - Built real installable **Progressive Web App (PWA)**: `public/manifest.webmanifest`, `public/sw.js` (network-first navigation, cache-first same-origin assets), generated `public/icons/icon-192.png` (6,482 B) & `public/icons/icon-512.png` (29,937 B), `src/hooks/usePwaInstall.js`, `src/components/shared/InstallAppModal.jsx` (native `beforeinstallprompt` + iOS Safari Home Screen + Bubblewrap/PWABuilder APK packaging guide — honest note that Gradle/Bubblewrap/adb are not installed locally), registered `/sw.js` in `src/main.jsx` (prod only).
  - Updated `LandingView.jsx`: added **Star on GitHub** pill button (`https://github.com/IamGeniusORG/Internvia_DeliveryDashboard`) in the top-right sticky header, `min-h-dvh`, `safe-top`.
  - Updated `ExploreFooter.jsx`: wired 5 real social links (`LinkedIn`, `YouTube`, `Instagram`, `GitHub`, `Devfolio` with custom SVG icon) and replaced dummy store badges with live **Get Web App (Android / APK)** and **Add to Home (iOS)** buttons launching `InstallAppModal`.
  - Mobile-first & edge-case polish: `viewport-fit=cover` + Apple web app tags (`index.html`); `safe-top`, `safe-bottom`, `safe-bottom-lg`, `touch-action: manipulation`, and `focus-visible` outlines (`index.css`); replaced all rigid `min-h-screen` / `h-screen` / `vh` with `dvh` (`RIGID_VH_HITS=0`); fixed Light Mode tokens in `EmptyState.jsx`; keyed `CodChangeCalculator` by `order.id` + negative tender guard + `inputMode="numeric"`; added proactive Auto-86 warning in `CartDrawer.jsx`; added `Escape` close & body-scroll lock on `OrdersView` mobile sheet and `RiderPicker`; converted `OutboxDrawer` to slide-up bottom sheet on `< sm`; added drag handles + safe-area insets on bottom sheets; upgraded inputs to `text-base sm:...` to prevent iOS auto-zoom; increased touch targets & `360px` card sizing across `TopHeader`, `BottomNav`, `OrdersView`, `OrderInspector`, `EarningsView`, `EarningsChart`, `TripHistoryList`, `ChefView`, `InventoryPanel`, `MenuDrawer`, `CartDrawer`; added `onError` image fallbacks.
  - Added edge-case tests in `src/test/profit.test.js` (cleared/NaN string settings) and `src/test/cod.test.js` (negative tender clamping).
  - Verified: `npm test` → **16/16 files, 61/61 tests passed**; `npm run lint` → **0 errors, 0 warnings**; `npm run build` → succeeded (`index-CKgOqHoo.js` 1,010.57 kB, `index-BDeCYSDv.css` 124.44 kB); `CONSOLE_LOG_HITS=0`; `OVERFLOW_X_HIDDEN_HITS=0`; `RIGID_VH_HITS=0`; `Snitch/` gitignored (`0` tracked). Playwright not installed locally — live phone / DevTools visual viewport capture pending user check.
- **[x] Automated Android APK Build & GitHub Release (`v1.0.3`) + LaunchSplash:**
  - Added `src/components/ui/LaunchSplash.jsx` (~1.28s orbital arc, specular sheen, golden spark twinkle, tap-to-skip, reduced-motion safe) mounted in `App.jsx`.
  - Wired live Vercel URL `https://crave-fleetpulse.vercel.app/` across `index.html` (`og:url` + canonical OG/Twitter images), `constants.js`, `ShareCardModal.jsx`, `InstallAppModal.jsx`, and `README.md`.
  - Created `twa-manifest.json` + `.github/workflows/android-release.yml` (Bubblewrap TWA + Gradle `assembleRelease` / `apksigner` fallback + `softprops/action-gh-release@v2`).
  - **Published Live Release:** GitHub Actions run `52065884168` (`v1.0.3`) **succeeded** — `FleetPulse-v1.0.3.apk` (**1,470,454 bytes / ~1.4 MB**) + `.sha256` published at `https://github.com/IamGeniusORG/Internvia_DeliveryDashboard/releases/tag/v1.0.3`.
  - Updated `README.md` top badge and `InstallAppModal.jsx` with the direct one-tap `FleetPulse-v1.0.3.apk` download link.
