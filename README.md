# crave ✦ & FleetPulse — Live Food Delivery Ecosystem

A responsive, local-first, 3-sided food delivery web application built with **React 18**, **Vite 6**, **Tailwind CSS v3**, **Framer Motion**, and **Leaflet** for **Step 1 (Beginner)** of the **Internvia Web Development Internship**.

Every order placed inside the **Customer Storefront (`crave`)** streams live across browser tabs into **Chef Studio** and the dark **FleetPulse Rider Cockpit** via **`BroadcastChannel` + versioned `localStorage`** — **zero backend setup and zero API keys required**.

---

## Core Modules

### 1. Customer Storefront (`crave ✦`)
- **Animated Editorial Landing Hero:** Ken Burns crossfading backdrops, ambient orbs, and an orbiting circular morphing dish stage cycling across 8 cuisines with interactive thumbnail selector and live shift telemetry.
- **Directory & Discovery:** 6 Kolkata delivery zones with live ETA adjustments, instant search (restaurants, cuisines, menu dishes), `Delivery` / `Dining Out` / `Nightlife` tabs, `Filters` modal, `Pure Veg` toggle, `Cuisines` dropdown, 14 craving circles, 15 unique restaurants with 25 local studio dish images, Favorites heart toggle, and Profile drawer.
- **Live Menu, Checkout & Order Tracker:** Per-dish food photography, working promo codes (`SAVE100`, `WELCOME30`, `FLAT50`), GST + free delivery logic, payment method selector, celebration confirmation screen, floating live order pill with elapsed clock, and 1–5★ post-delivery rating.
- **Explore Accordions & Light Footer:** 5 expandable discovery accordions where every pill navigates and filters live, paired with region/language selectors and a clean 5-column footer.

### 2. Kitchen Console (`Chef Studio ✦`)
- **Per-Kitchen Live Stats Engine:** Switching kitchens dynamically updates Running Orders, Order Requests, Total Revenue, Rating, Review Count, Avg Prep Time, Top Seller, 7-slot hourly demand chart, Reviews, and Withdrawable Payout Balance.
- **Live Menu Manager:** Add brand-new dishes (with photo picker & veg/non-veg toggle) or pause/resume items — updates appear instantaneously inside the Customer Storefront menu.
- **Live Kitchen Queue:** Scope between `All Live` and selected kitchen only, advance tickets from `New Ticket` → `Cooking` → `Ready for Rider Pickup`.

### 3. Delivery Partner Cockpit (`FleetPulse ✦`)
- **Dark-Mode Dispatch Console:** Built with crisp obsidian design tokens (`#0B0D12` canvas, `#13161F` cards, `#242936` hairlines, `#E23744` crimson, `#10B981` emerald, `#F59E0B` amber).
- **Split-Screen Live Queue & Route Inspector:** Defaults to `Live Queue` (Active trips pinned above Incoming requests with pulsing amber countdown rings); `Completed` tab renders sleek single-row payout receipts. Collapses into a smooth slide-up bottom sheet on mobile/tablet (`< 1024px`).
- **Real Interactive Maps & Full-Screen Navigation (`Zero API Key`):**
  - Powered by **Leaflet** + free **OpenStreetMap** tiles (dark obsidian CSS theme), **Esri World Imagery** satellite layer, and free **OSRM driving router** with real Kolkata street polylines & turn-by-turn directions.
  - Real browser **GPS tracking** (`Use GPS`), **Full-Screen Expand Pop-Up** (`⤢`) with `Dark` / `Street` / `Satellite` switcher, clickable turn-by-turn steps that fly directly to each street turn, `Copy GPS`, and one-tap **Open in Google Maps**.
- **Daily Earnings & Performance Metrics:** Hero crimson-tinted earnings card (`Base Fare | Tips | Incentives`), milestone progress (`4 -> ₹120`, `7 -> ₹250`, `10 -> ₹450`), `Daily / Weekly` bar chart, radial Shift Target ring, 2×2 KPI grid, and customer feedback chips.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, JavaScript (ES6+), Tailwind CSS v3
- **Typography:** Playfair Display, Cormorant Garamond, Plus Jakarta Sans (`tabular-nums`)
- **Motion & Icons:** Framer Motion (`reducedMotion="user"`), Lucide React
- **Maps & Routing:** Leaflet, OpenStreetMap tiles, Esri World Imagery, OSRM free routing API, Browser Geolocation API
- **State & Sync:** React Context + `useReducer`, versioned `localStorage`, `BroadcastChannel` cross-tab sync
- **Testing & Quality:** Vitest (24 unit tests across 7 suites), ESLint (0 errors, 0 warnings)

---

## Local Development

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Run unit tests
npm test

# Lint codebase
npm run lint

# Build for production
npm run build
```

---

## Live Cross-Tab Testing Tip

Open the deployed site (or `http://localhost:5173/`) in **two side-by-side tabs**:
1. Tab 1: **crave** (Customer) or **Chef Studio**
2. Tab 2: **Rider** (`FleetPulse`)

Place an order, add a dish, advance delivery status, toggle Online/Offline, or rate a completed trip — both tabs sync instantaneously via browser storage + `BroadcastChannel`.

---

## Deployment

Configured for one-click static deployment on **Vercel** (`vercel.json` included):
- Framework Preset: **Vite**
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables: **None required**

---

Built by **Tanmay Dey** (`iamGeniusORG`) for the **Internvia Web Development Internship — Step 1 Capstone**.
