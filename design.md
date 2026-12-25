# Design Specs

## State & Data Schemas

### Order Object
```json
{
  "id": "ORD-8492",
  "restaurantName": "Biryani Blues Express",
  "pickupAddress": "Sector 5, Salt Lake",
  "customerName": "Aarav Sen",
  "dropoffAddress": "Block B, New Town Action Area 1",
  "distanceKm": 4.2,
  "estimatedMins": 22,
  "actualMins": null,
  "itemsCount": 3,
  "baseFare": 65,
  "tip": 20,
  "rating": null,
  "status": "Pending",
  "createdAt": "2026-12-25T12:15:00Z",
  "deliveredAt": null
}
```

### Order State Machine
* `Pending` -> `Accepted` (CTA: "Accept Order", secondary: "Skip")
* `Accepted` -> `Picked Up` (CTA: "Confirm Pickup")
* `Picked Up` -> `Delivered` (CTA: "Mark Delivered" -> triggers payout & KPI update)
* `Delivered` -> Terminal state (displayed in Trip History & Delivered filter)

### Persisted LocalStorage Payload (`internvia_delivery_v1`)
```json
{
  "version": 1,
  "isOnline": true,
  "orders": [],
  "rejectedCount": 1,
  "dailyTargetOrders": 10,
  "weeklyEarnings": [
    { "day": "Mon", "payout": 820, "orders": 9 },
    { "day": "Tue", "payout": 950, "orders": 11 }
  ]
}
```

### Incentive Tier Rules (Canonical)
* **Tier 1:** Complete `4` orders -> Unlock `₹120` bonus
* **Tier 2:** Complete `7` orders -> Unlock `₹250` total bonus
* **Tier 3:** Complete `10` orders -> Unlock `₹450` total bonus

## UI/UX Design Language (Zomato-Inspired)
* **Visual Direction:** High-contrast, crisp utility dashboard designed for outdoor readability and quick glances.
* **Color Palette:**
  * **Brand Primary:** Zomato Crimson `#E23744` (hover `#C82333`) for primary actions and active nav indicators.
  * **Canvas Background:** Cool Off-White `#F8FAFC` (`bg-slate-50`).
  * **Card Surface:** Pure White `#FFFFFF` with subtle `border-slate-200` and soft elevation (`shadow-sm`).
  * **Primary Text:** Deep Slate `#0F172A` (`text-slate-900`); Secondary Text: `#475569` (`text-slate-600`).
  * **Semantic Accents:**
    * Online / Delivered / Payouts: Emerald `#10B981` (`bg-emerald-50 text-emerald-700`)
    * Pending / Rating / Streak: Amber `#F59E0B` (`bg-amber-50 text-amber-700`)
    * Accepted / Picked Up: Blue/Indigo `#2563EB` (`bg-blue-50 text-blue-700`)
    * Offline / Skip / Alert: Rose `#E11D48` (`bg-rose-50 text-rose-700`)
* **Typography:** `Inter` / system sans-serif with `tabular-nums` on all currency amounts, distances, and timers so numbers never jitter when updating.

## Responsive Layout Map
* **Mobile (`< 768px`):** Sticky compact top header (Shift toggle + today's payout pill), single-column stacked cards, fixed bottom navigation bar (Orders / Earnings / Metrics) with safe bottom padding (`pb-24`).
* **Tablet (`768px - 1023px`):** Collapsed icon-only sidebar (expandable) + 2-column KPI/order card grid.
* **Desktop (`>= 1024px`):** Persistent collapsible sidebar (`w-64` expanded / `w-20` collapsed), spacious `max-w-7xl` content container, multi-column split layouts for earnings chart + trip history.
