# FleetPulse ✦ — Delivery Partner Dashboard (`Internvia_DeliveryDashboard`)

[![Live Web App](https://img.shields.io/badge/Live_Demo-crave--fleetpulse.vercel.app-E23744?style=for-the-badge&logo=vercel&logoColor=white)](https://crave-fleetpulse.vercel.app/)
[![Mobile Web App](https://img.shields.io/badge/Install_Mobile_App-PWA_Ready-10B981?style=for-the-badge&logo=googlechrome&logoColor=white)](https://crave-fleetpulse.vercel.app/)
[![Download Android APK](https://img.shields.io/badge/Download_APK-v1.0.3_(1.4_MB)-F59E0B?style=for-the-badge&logo=android&logoColor=white)](https://github.com/IamGeniusORG/Internvia_DeliveryDashboard/releases/latest/download/FleetPulse-v1.0.3.apk)
[![GitHub Stars](https://img.shields.io/github/stars/IamGeniusORG/Internvia_DeliveryDashboard?style=for-the-badge&logo=github&color=13161F)](https://github.com/IamGeniusORG/Internvia_DeliveryDashboard)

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
- **Shift Highlights & Shift Reset:** Derived feedback summary chips + a **2-tap guarded Reset Shift** control wiping both `localStorage` and IndexedDB cleanly.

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

---

## Key Engineering Decisions & Reliability Guarantees

| Area | Standard Clone Dashboard | FleetPulse Engineering Design |
| --- | --- | --- |
| **Order Economics** | Shows raw gross payout only | Pure **True Profit Engine** deducting pickup/drop/return dead-miles, fuel burn, and vehicle wear (`₹/hr` + `Accept / Borderline / Skip`) |
| **Inventory Integrity** | Fake `inStock` boolean toggle | **Atomic Dexie.js** `reserve → commit → release` transactions, append-only `stock_ledger`, Burn-Rate ETA, and live multi-dish **Auto-86** |
| **Offline Resilience** | Fails silently without signal | IndexedDB **FIFO Outbox** with unique `opId`s, simulated conflict injection, and non-blocking conflict isolation |
| **Cash Handling** | No COD tracking | **COD Float Cap Guard** + quick doorstep **Change Calculator** (`Exact`, `₹200`–`₹2,000`) + 2-tap guarded cash deposit |
| **Maps & GPS** | Paid Google Maps API key or static image | Free **Leaflet + OpenStreetMap + OSRM** road routing + Esri Satellite fullscreen + automatic dark SVG vector fallback |
| **Mobile & Motion** | Rigid `100vh` & desktop-first cards | `dvh` heights, `viewport-fit=cover` safe areas, `16px` mobile inputs (no iOS zoom), `Escape`/scroll-locked bottom sheets, and ~1.28s `LaunchSplash` |
| **Verification** | Untested UI prototype | **61 passing Vitest tests across 16 suites** (incl. real IndexedDB via `fake-indexeddb`), **0 ESLint errors/warnings**, clean Vite build |

---

## Live Demo & Showcase

<a href="https://crave-fleetpulse.vercel.app/">
  <img src="docs/fleetpulse-showcase.svg" alt="FleetPulse Interactive Workspace Showcase — animated Orders dispatch, live OSRM route map, True Profit engine, and Dexie.js Auto-86 inventory" width="100%" />
</a>

- **Live App (Vercel):** [https://crave-fleetpulse.vercel.app/](https://crave-fleetpulse.vercel.app/)
- **GitHub Repository:** [IamGeniusORG/Internvia_DeliveryDashboard](https://github.com/IamGeniusORG/Internvia_DeliveryDashboard) *(Star on GitHub button integrated in Landing hero header)*
- **Launch Polish:** Includes a ~1.28s animated `LaunchSplash` boot screen (orbital SVG arc, specular icon sweep, golden spark twinkle, tap-to-skip, reduced-motion safe).

---

## Mobile Web App (PWA) & Optional Android APK

This project ships as a real installable **Progressive Web App (PWA)** (`public/manifest.webmanifest`, `public/sw.js`, `public/icons/icon-192.png`, `public/icons/icon-512.png`).

- **One-Tap Android APK Download:** Grab the signed Trusted Web Activity APK directly from [GitHub Releases (`v1.0.3`, ~1.4 MB)](https://github.com/IamGeniusORG/Internvia_DeliveryDashboard/releases/tag/v1.0.3) — [Direct download `FleetPulse-v1.0.3.apk`](https://github.com/IamGeniusORG/Internvia_DeliveryDashboard/releases/download/v1.0.3/FleetPulse-v1.0.3.apk) *(SHA-256 checksum included)*. Automatically rebuilt on every `v*` tag via `.github/workflows/android-release.yml`.
- **Android / Desktop (Chrome / Edge):** Open [crave-fleetpulse.vercel.app](https://crave-fleetpulse.vercel.app/) and tap **Get Web App** in the footer (native `beforeinstallprompt` sheet) or **⋮ → Add to Home screen**.
- **iPhone / iPad (Safari):** Open [crave-fleetpulse.vercel.app](https://crave-fleetpulse.vercel.app/) and tap **Add to Home** in the footer for guided steps (**Share → Add to Home Screen**).

---

## Tech Stack

- **Frontend:** React 18, Vite 6, JavaScript (ES6+), Tailwind CSS v3 (`darkMode: 'class'`, dark-default with View Transitions ripple toggle)
- **Installable Mobile Web App (PWA):** `manifest.webmanifest`, offline-ready shell `sw.js`, `192×192` & `512×512` PNG icons, `beforeinstallprompt` install flow + iOS Home Screen & PWABuilder APK export
- **Typography:** Playfair Display, Cormorant Garamond, Plus Jakarta Sans (`tabular-nums`)
- **Local Database:** Dexie.js 4 + `dexie-react-hooks` (IndexedDB, zero COOP/COEP headers) + versioned `localStorage` + `BroadcastChannel`
- **Motion & Icons:** Framer Motion (`reducedMotion="user"`) + CSS `@media (prefers-reduced-motion: reduce)`, Lucide React
- **Maps & Routing:** Leaflet, OpenStreetMap tiles, Esri World Imagery, OSRM free routing API, Nominatim reverse geocoding, Browser Geolocation API (with offline SVG fallback)
- **Catalog:** 36 restaurants, 121 menu items, 28 cuisines, 30 local editorial food images
- **Testing & Quality:** Vitest + `fake-indexeddb` (**61 unit & IndexedDB integration tests across 16 suites**), ESLint (**0 errors, 0 warnings**)

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest suite (16 files, 61 tests)
npm run lint     # Run ESLint (0 errors, 0 warnings)
npm run build    # Build production bundle into dist/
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
