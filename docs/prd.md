# Product Requirements Document (PRD)
**Project:** Internvia_DeliveryDashboard
**Author:** Tanmay Dey
**Domain Reference:** Zomato-inspired E-Commerce Delivery Partner Dashboard
**Objective:** Build a responsive, local-first delivery partner dashboard in React (Vite) for Step 1 (Beginner) of the Internvia Web Development Internship, optimized for real-world usability, clean state management, and automated code review.

## Target User Personas
- **Delivery Partner (Primary User):** Field worker operating primarily on a smartphone with one hand between rides. Needs instant visibility into incoming gigs, one-tap order progression, live payout tracking, and daily incentive targets.
- **Technical Reviewer / Automated Evaluator:** Internship assessor reviewing component modularity, responsive layout stability, state persistence, edge-case handling, and documentation quality.

## Core Business Logic
- **Shift Toggle (Online / Offline):**
  - When **Online**, the partner can view and accept incoming `Pending` orders and progress active orders.
  - When **Offline**, new `Pending` order acceptance is paused with a clear status banner, while any already `Accepted` or `Picked Up` order can still be completed safely.
- **Order Lifecycle State Machine:**
  - Every order follows a strict linear flow: `Pending` -> `Accepted` -> `Picked Up` -> `Delivered`.
  - Moving an order to `Delivered` atomically updates daily earnings (base fare + tip + unlocked incentive bonus), increments the completed order count, logs a trip history record, and recalculates partner KPIs.
  - Partners may also reject/skip a `Pending` order (decrementing acceptance rate slightly and removing it from the active queue).
- **Dynamic Earnings & Incentive Calculation:**
  - Total Daily Payout = Sum of `baseFare` + Sum of `tip` + `incentiveBonus`.
  - Milestone incentives unlock automatically based on completed orders (see `design.md` for canonical tier rules: 4 orders = ₹120, 7 orders = ₹250, 10 orders = ₹450).
- **Live Performance KPIs:**
  - Tracks Customer Rating (out of 5.0), On-Time Delivery %, Acceptance Rate %, Average Delivery Duration (mins), and Daily Shift Target progress.

## Must-Have Features (MVP)
1. **Active Orders Tracker:** Interactive order cards (pickup restaurant, drop-off location, distance in km, payout breakdown, ETA), status filter tabs (`All`, `Pending`, `Active`, `Delivered`), one-tap status progression buttons, and header Online/Offline toggle.
2. **Daily Earnings & Payout Panel:** Live summary cards (Total Payout, Base Fare, Tips, Incentive Bonus, Completed Orders), interactive Daily/Weekly bar chart visualization, and a filterable completed trip history list.
3. **Performance Metrics Dashboard:** KPI stat cards with visual progress bars/rings, daily target tracker, and contextual performance badges (e.g., "Top Rated", "Peak Hour Ready").
4. **Mobile-First Responsive Navigation:** Collapsible left sidebar on desktop/tablet, thumb-friendly bottom navigation bar on mobile, and strict zero horizontal overflow across viewports (320px to 1440px+).
5. **Persistence & UX Polish:** Full `localStorage` state persistence across reloads, instant toast notifications for state transitions, graceful empty states per tab/filter, and a "Reset Demo Data" utility for evaluators.

## Out of Scope (MVP Boundaries)
- Live backend server, authentication, or real GPS/WebSocket tracking.
- Third-party payment gateway integration.
