# FleetPulse ✦ — Delivery Partner Dashboard (`Internvia_DeliveryDashboard`)

A mobile-first, dark-default **delivery partner decision cockpit** built with **React 18**, **Vite 6**, **Tailwind CSS v3**, **Framer Motion**, **Leaflet**, and **Dexie.js (IndexedDB)** for **Step 1 (Beginner)** of the **Internvia Web Development Internship**.

**FleetPulse** is the flagship experience for tracking active orders, daily earnings, and live partner KPIs — enhanced with standout, zero-backend rider decision tools that go beyond a standard delivery dashboard: **True Net Profit & Reject Score**, **Unpaid Kitchen-Wait Meter & Delay Risk**, **COD Cash-Float Guard & Change Calculator**, **Offline-First Outbox with FIFO Replay & Conflict Isolation**, **"Where to Park Next" Demand-to-Rider Heatmap**, and a **Dexie.js Recipe-Driven Inventory Engine with Live Auto-86 Propagation**.

Linked supporting portals (**`crave ✦`** Customer Storefront and **`Chef Studio ✦`** Kitchen & Inventory Console) stay synced in real time across views and browser tabs via `localStorage`, `BroadcastChannel`, and Dexie `useLiveQuery` — with **zero backend server, zero Supabase/Firebase, and zero API keys required**.

---

## Core `FleetPulse` Dashboard Views

### 1. Orders Console (`Orders` Tab — Default)
- **Rider Cockpit Strip:** Pulsing `Online / Offline` shift toggle, tap-to-locate live GPS zone pill (OSM Nominatim reverse geocoding), live Today's Payout (`tabular-nums`), and animated bonus-tier progress bar.
- **Decision Controls Bar:** Quick access to **Bike / Fuel & Return-Zone Settings** (`RiderSettingsModal`) and **Where to Park Next** SVG demand-to-rider heatmap (`ZoneHeatmapModal`).
- **True Profit & Reject Score:** Every order computes real take-home profit:
  `Net Profit = Gross Payout - Fuel Cost ((pickupKm + dropKm + returnDeadKm) / mileageKmpl * fuelPrice) - Wear Cost`
  plus effective `₹/hr`, `Accept` / `Borderline` / `Skip` verdict pill, and `Homeward` / `Dead-End` return-zone bias badge.
- **Clean Queue Separation:** Defaults to **Live Queue** (`Needs You` / `Active Trips` pinned above `Waiting on Others` / `Incoming Requests`); completed orders tuck neatly into **Completed** as compact single-row receipt strips.
- **Sticky Trip Inspector & Mobile Bottom Sheet:**
  - Desktop (`≥ 1024px`): split-screen sticky right-hand inspector alongside the left queue.
  - Mobile (`< 1024px`): smooth slide-up bottom sheet drawer when tapping any order.
  - **Live Route Map + Offline Vector Fallback:** Free Leaflet + OpenStreetMap dark tiles + OSRM turn-by-turn road routing + Esri Satellite fullscreen modal (`⤢`) + automatic dark animated SVG route preview when offline or tiles fail.
  - **Unpaid Kitchen-Wait Meter & Delay Risk:** Pulls active unpacked ticket counts and Dexie stock risks to display `Quick` / `Busy` / `Jammed` badges, plus a ticking `Arrived at Pickup` stopwatch that logs wait durations to Dexie `wait_logs`.
  - **COD Guard, Contacts & Audit Log:** Cash-on-delivery banner with float-cap breach warnings, quick **Change Calculator** (`Exact`, `₹200`, `₹500`, `₹1,000`, `₹2,000`), mobile-visible `tel:` & Open in Maps links, **Order Timeline**, declarative multi-role workflow guards, and a **2-tap Confirm Guard** (`useConfirmTap`) on destructive actions.
- **Offline-First Outbox (`Header` Net / Offline Switch):** Toggle **Simulate Offline** to queue rider actions in IndexedDB with unique `opId`s, trigger a simulated dispatch conflict, reconnect to replay strictly **FIFO**, and verify conflicting ops are isolated without blocking subsequent valid queued actions.

### 2. Daily Earnings & Payouts (`Earnings` Tab)
- **Live Hero Payout Card:** Total earnings derived directly from delivered orders, dynamic **% vs. yesterday** badge, **Gross vs. Est. Fuel & Wear vs. Net Take-Home** breakdown, and **Base Fare / Tips / Incentives / Cash vs. Digital** split.
- **COD Cash Drawer Card:** Tracks cash held against your daily deposit cap with a **2-tap guarded Deposit Cash** action.
- **Daily Incentive Milestones:** `4 → ₹120` (Bronze), `7 → ₹250` (Silver), `10 → ₹450` (Gold) updating live the instant an order is delivered.
- **Responsive Earnings Chart & Filterable Ledger:** Toggle between `Daily` slot and `Weekly` 7-day bar charts (Today highlighted), paired with `All / Cash / Digital` filter pills and sort (`Recent` / `Top pay`).

### 3. Performance Metrics (`Metrics` Tab)
- **Daily Shift Target Hero:** Radial SVG progress ring (`X / Y` orders), partner tier badge, distance completed, and live **online shift duration** pill derived from `shiftStartedAt`.
- **2×2 KPI Grid:** Deterministically derived **Customer Rating**, **On-Time Delivery %**, **Acceptance Rate**, and **Avg Delivery Time** (vs. zone target).
- **Slowest Kitchens Today & Where to Park Next:** Live restaurant wait leaderboard aggregated from Dexie `wait_logs` + top-scoring demand zone card opening the interactive SVG heatmap.
- **Shift Highlights & Reviewer Reset:** Derived feedback summary chips + a **2-tap guarded Reset Demo Data** control wiping both `localStorage` and IndexedDB cleanly.

---

## Local-First Architecture (Dexie.js 7-Store DB)

```text
  [ crave ✦ Storefront ]  <--->  [ Chef Studio ✦ ]  <--->  [ FleetPulse ✦ Rider ]
            |                           |                           |
            +---------------------------+---------------------------+
                                        |
                    +-------------------+-------------------+
                    |                                       |
      [ localStorage + BroadcastChannel ]        [ Dexie.js: FleetPulseDB ]
       - orders, cart, user, favorites            - ingredients (14 raw items)
       - kitchenOpen, chef menu overrides         - recipes (BOM for 121 dishes)
       - cross-tab live sync bus                  - stock_ledger (append-only)
                                                  - stock_reservations (held/commit/release)
                                                  - outbox (FIFO offline replay queue)
                                                  - wait_logs (pickup wait history)
                                                  - settings (bike, fuel, COD cap, zone)
```

- **Atomic Reserve → Commit → Release:** Checkout reserves raw ingredients inside a single Dexie read/write transaction (rolling back completely on `InsufficientStockError` so partial holds can never happen). Packing / pickup commits the deduction (`onHandQty -= qty`, `reservedQty -= qty`). Cancellation or rider skip releases held stock automatically.
- **Live Auto-86 Propagation:** `computeMaxServings(dishId, ingredientsMap, recipes)` runs live via `useLiveQuery`. Draining **`Burger Bun`** to `0` inside **Chef Studio → Inventory** flips every dependent burger across **crave** to `Auto-86: Out of Burger Bun` immediately while pizzas, biryanis, and waffles remain orderable.
- **Burn-Rate Stockout ETA:** Calculates trailing hourly consumption from negative `stock_ledger` deltas (returning `null` when idle so the UI never displays `Infinity` or `NaN`).

---

## 60-Second Interactive Reviewer Walkthrough

1. **Test True Profit & COD Guard (`Orders` Tab):** Tap **Bike / Fuel** in the Decision Controls Bar to adjust mileage, fuel price, or **Heading Home / Return Zone** bias — watch order verdicts (`Accept` / `Borderline` / `Skip`) and net `₹/hr` recalculate live. Select a COD order (`ORD-8489`) to test the quick **Change Calculator** and advance it to **Delivered** to see `COD Due → Paid` and earnings/incentives update.
2. **Test Wait Meter & Slowest Kitchens (`Orders` → `Metrics`):** On an accepted trip, tap **Arrived at Pickup** to start the ticking unpaid wait stopwatch. Open **Metrics** to inspect **Slowest Kitchens Today** and tap **Where to Park Next** to relocate your rider zone on the SVG demand heatmap.
3. **Test Offline Outbox Replay (`Header`):** Click **Net** in the top header, enable **Simulate Offline**, perform 2–3 order actions, arm a **Simulated Conflict** on one queued row, then toggle back **Online** — verify valid ops sync strictly FIFO while the conflict is isolated cleanly.
4. **Test Recipe Auto-86 (`Chef Studio` → `crave`):** Switch to **Chef Studio → Inventory**, note **`Burger Bun`** is intentionally seeded low (`4 pcs`), click **Drain → Confirm 0**, then switch to **Customer (`crave`)** and open a burger restaurant — every burger is live-locked as **`Auto-86: Out of Burger Bun`** while unrelated dishes remain orderable. Click **+10pcs** (or 2-tap **Reset Demo Data**) to restore immediately.
5. **Test Mobile Responsiveness:** Resize DevTools to `360px` and `390px` — confirm sticky layout (`overflow-x-clip`), thumb-friendly bottom nav (`Orders`, `Earnings`, `Metrics`), `44px+` touch targets, bottom-sheet drawers, and zero horizontal overflow.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, JavaScript (ES6+), Tailwind CSS v3 (`darkMode: 'class'`, dark-default with View Transitions ripple toggle)
- **Installable Mobile Web App (PWA):** `manifest.webmanifest`, offline-ready shell `sw.js`, `192×192` & `512×512` PNG icons, `beforeinstallprompt` install flow + iOS Home Screen & Bubblewrap/PWABuilder APK guide (`InstallAppModal.jsx`)
- **Typography:** Playfair Display, Cormorant Garamond, Plus Jakarta Sans (`tabular-nums`)
- **Local Database:** Dexie.js 4 + `dexie-react-hooks` (IndexedDB, zero COOP/COEP headers) + versioned `localStorage` + `BroadcastChannel`
- **Motion & Icons:** Framer Motion (`reducedMotion="user"`) + CSS `@media (prefers-reduced-motion: reduce)`, Lucide React
- **Maps & Routing:** Leaflet, OpenStreetMap tiles, Esri World Imagery, OSRM free routing API, Nominatim reverse geocoding, Browser Geolocation API (with offline SVG fallback)
- **Catalog:** 36 restaurants, 121 menu items, 28 cuisines, 30 local editorial food images
- **Testing & Quality:** Vitest + `fake-indexeddb` (**60 unit & IndexedDB integration tests across 16 suites**), ESLint (**0 errors, 0 warnings**)

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest suite (16 files, 60 tests)
npm run lint     # Run ESLint (0 errors, 0 warnings)
npm run build    # Build production bundle into dist/
```

---

## Live Demo & Screenshots

- **Live Demo (Vercel):** `<add-your-vercel-url-after-deploy>`
- **GitHub Repo:** [IamGeniusORG/Internvia_DeliveryDashboard](https://github.com/IamGeniusORG/Internvia_DeliveryDashboard) *(Star on GitHub button integrated in Landing hero header)*
- **Screenshots:** Add mobile (`390×844`) and desktop (`1440×900`) captures of `Orders`, `Earnings`, `Metrics`, and `Chef Studio → Inventory` inside `docs/screenshots/` before final submission.

---

## Mobile Web App (PWA) & Optional Android APK

This project ships as a real installable **Progressive Web App (PWA)** (`public/manifest.webmanifest`, `public/sw.js`, `public/icons/icon-192.png`, `public/icons/icon-512.png`).
- **Android / Desktop (Chrome / Edge):** Tap **Get Web App** in the footer (fires native install prompt) or **⋮ → Add to Home screen**.
- **iPhone / iPad (Safari):** Tap **Add to Home** in the footer for step-by-step instructions (`Share → Add to Home Screen`).
- **Optional Signed Android APK (TWA):** Because local Gradle/Bubblewrap is not bundled in this repo, generate a store-ready APK directly from your deployed Vercel URL using free [PWABuilder](https://www.pwabuilder.com/) or:
  ```bash
  npx @bubblewrap/cli init --manifest https://<your-vercel-url>/manifest.webmanifest
  npx @bubblewrap/cli build
  ```

---

## Connect

- **LinkedIn:** [tanmay-dey005](https://www.linkedin.com/in/tanmay-dey005/)
- **YouTube:** [@blox2buildofficial](https://www.youtube.com/@blox2buildofficial)
- **Instagram:** [@tdteddyorg](https://www.instagram.com/tdteddyorg?dmpr=MTUxODhtenMyOThhNw%3D%3D)
- **GitHub:** [IamGeniusORG](https://github.com/IamGeniusORG)
- **Devfolio:** [@TeddyOFF005](https://devfolio.co/@TeddyOFF005)

---

## Deployment

Configured for zero-config static deployment on **Vercel** (`vercel.json` included with SPA rewrite):
- Framework Preset: **Vite**
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables: **None required**

---

Built by **Tanmay Dey** (`iamGeniusORG`) for the **Internvia Web Development Internship — Step 1 Capstone**.
