# FleetPulse ✦ — Delivery Partner Dashboard (`Internvia_DeliveryDashboard`)

A mobile-first, dark-mode **delivery partner dashboard** built with **React 18**, **Vite 6**, **Tailwind CSS v3**, **Framer Motion**, and **Leaflet** for **Step 1 (Beginner)** of the **Internvia Web Development Internship**.

**FleetPulse** is the flagship experience for tracking active orders, daily earnings, and live partner KPIs — backed by versioned `localStorage` persistence and `BroadcastChannel` cross-tab sync. Supporting **`crave ✦`** (Customer Storefront) and **`Chef Studio ✦`** views remain linked through the header 3-way switcher so reviewers can place a live order and immediately watch it flow into the Rider cockpit (**zero backend and zero API keys required**).

---

## Core `FleetPulse` Dashboard Views

### 1. Orders Console (`Orders` Tab — Default)
- **Rider Cockpit Strip:** Pulsing `Online / Offline` shift toggle, tap-to-locate live GPS zone pill (OSM Nominatim reverse geocoding), live Today's Payout (`tabular-nums`), and animated bonus-tier progress bar.
- **Clean Queue Separation:** Defaults to **Live Queue** (`Active Trips` pinned above `Incoming Requests` with a live ticking countdown ring); finished orders tuck neatly into **Completed** as compact single-row payout receipts with payment and rating badges.
- **Sticky Trip Inspector & Mobile Bottom Sheet:**
  - Desktop (`≥ 1024px`): split-screen sticky right-hand inspector alongside the left queue.
  - Mobile (`< 1024px`): smooth slide-up bottom sheet drawer when tapping any order.
  - **Live Route Map + Offline Vector Fallback:** Free Leaflet + OpenStreetMap dark tiles + OSRM turn-by-turn road routing + Esri Satellite fullscreen modal (`⤢`) + automatic dark animated SVG route preview when offline or tiles fail.
  - **COD Settlement, Contacts & Audit Log:** Cash-on-delivery banner (`COD Due` → auto-flips to `Paid` on `Delivered`), mobile-visible `tel:` Call link & Open in Maps link, per-order **Order Timeline** (`action · actor · role · timestamp`), declarative transition guards (`Pending → Accepted → Picked Up → Delivered`), and a **2-tap Confirm Guard** (`useConfirmTap`) on **Skip**.

### 2. Daily Earnings & Payouts (`Earnings` Tab)
- **Live Hero Payout Card:** Total earnings derived directly from delivered orders, dynamic **% vs. yesterday** badge (computed from `weeklyEarnings`), and responsive `grid-cols-2 sm:grid-cols-4` breakdown into **Base Fare**, **Tips**, **Incentives**, and **Cash / Digital** totals with trip counts.
- **Daily Incentive Milestones:** `4 → ₹120` (Bronze), `7 → ₹250` (Silver), `10 → ₹450` (Gold) updating live the instant an order is delivered.
- **Responsive Earnings Chart & Filterable Ledger:** Toggle between `Daily` slot and `Weekly` 7-day bar charts (Today highlighted), paired with `All / Cash / Digital` filter pills and sort (`Recent` / `Top pay`) on completed trip receipts.

### 3. Performance Metrics (`Metrics` Tab)
- **Daily Shift Target Hero:** Radial SVG progress ring (`X / Y` orders), partner tier badge (`Platinum` / `Gold` / `Active`), distance completed, and live **online shift duration** pill derived from `shiftStartedAt`.
- **2×2 KPI Grid:** Deterministically derived **Customer Rating**, **On-Time Delivery %**, **Acceptance Rate**, and **Avg Delivery Time** (vs. 24-min zone target).
- **Live Shift Highlights & Reviewer Reset:** Derived feedback summary chips + a **2-tap guarded Reset Demo Data** control so reviewers can safely reset and replay every flow.

---

## Supporting Live-Sync Portals (`crave` & `Chef Studio`)
- Accessible from the single header 3-way switcher (`crave | Chef Studio | Rider`): place an order with `UPI` / `Card` / `Cash` in `crave` or manage dishes in `Chef Studio` and watch `FleetPulse` update instantaneously across tabs.
- Includes a **Share Card Popup** with project preview image, Open Graph / Twitter Card meta tags, live URL copy, and downloadable preview card.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, JavaScript (ES6+), Tailwind CSS v3
- **Typography:** Playfair Display, Cormorant Garamond, Plus Jakarta Sans (`tabular-nums`)
- **Motion & Icons:** Framer Motion (`reducedMotion="user"`) + CSS `@media (prefers-reduced-motion: reduce)`, Lucide React
- **Maps & Routing:** Leaflet, OpenStreetMap tiles, Esri World Imagery, OSRM free routing API, Nominatim reverse geocoding, Browser Geolocation API (with offline SVG route fallback)
- **State & Persistence:** React Context + `useReducer`, declarative workflow table (`src/shared/orderWorkflow.js`), optimistic guard/rollback helper, versioned `localStorage`, `BroadcastChannel`
- **Testing & Quality:** Vitest (**33 unit tests across 8 suites**), ESLint (**0 errors, 0 warnings**)

---

## Reviewer Test Walkthrough

1. **Orders Tab:** Tap any order card (opens sticky inspector on desktop / bottom sheet on mobile). Toggle **Offline** to verify `Pending` accept is blocked while active trips stay completable. Advance the COD order (`ORD-8489`) to **Delivered** and watch `COD Due` flip to `Paid`, the **Order Timeline** update, and payout/bonus recalculate immediately. Tap **Skip** once on a `Pending` order to test the 2-tap confirm guard (`Tap to Skip`).
2. **Earnings Tab:** Confirm Today's Total Earnings, live `% vs yesterday`, **Base Fare / Tips / Incentives / Cash vs. Digital** split, `Daily / Weekly` chart toggle, and `All / Cash / Digital` receipt ledger filters.
3. **Metrics Tab:** Inspect the radial Shift Target ring, live shift duration, 2×2 KPI cards, derived shift highlight chips, and use the 2-tap **Reset Demo Data** control to replay from clean seed state.
4. **Mobile Check:** Resize DevTools to `360px` and `390px` — confirm clean header rows, bottom navigation (`Orders`, `Earnings`, `Metrics`), `44px+` touch targets, slide-up trip sheet, and zero horizontal overflow.

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest suite (8 files, 33 tests)
npm run lint     # Run ESLint
npm run build    # Build production bundle into dist/
```

---

## Deployment

Configured for zero-config static deployment on **Vercel** (`vercel.json` included with SPA rewrite):
- Framework Preset: **Vite**
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables: **None required**

---

Built by **Tanmay Dey** (`iamGeniusORG`) for the **Internvia Web Development Internship — Step 1 Capstone**.
