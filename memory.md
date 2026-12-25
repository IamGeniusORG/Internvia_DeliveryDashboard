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

## Latest Simplification
- Removed unnecessary `server/`, `supabase/`, `src/lib/`, `src/services/`, `.env.example`, `@supabase/supabase-js`, and `socket.io-client` to keep Step 1 lightweight, zero-config, and review-ready.
