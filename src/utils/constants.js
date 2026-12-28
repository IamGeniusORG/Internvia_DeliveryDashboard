export const STORAGE_KEY = 'internvia_delivery_v1';
export const STORAGE_VERSION = 1;
export const CART_STORAGE_KEY = 'internvia_cart_v1';
export const USER_STORAGE_KEY = 'internvia_user_v1';
export const REALTIME_CHANNEL_NAME = 'internvia_realtime_v1';

export const APP_MODES = Object.freeze({
  LANDING: 'landing',
  STOREFRONT: 'storefront',
  FLEETPULSE_HUB: 'fleetpulse_hub',
  CHEF: 'chef',
  PARTNER: 'partner',
});

export const FAVORITES_STORAGE_KEY = 'internvia_favorites_v1';
export const CHEF_MENU_STORAGE_KEY = 'internvia_chef_menu_v1';
export const CHEF_PAYOUT_STORAGE_KEY = 'internvia_chef_payout_v1';
export const LIVE_GPS_STORAGE_KEY = 'internvia_live_gps_v1';
export const THEME_STORAGE_KEY = 'internvia_theme_v1';

export const STORE_TABS = Object.freeze({
  DELIVERY: 'Delivery',
  DINING: 'Dining Out',
  NIGHTLIFE: 'Nightlife',
});

export const ORDER_STATUS = Object.freeze({
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  PICKED_UP: 'Picked Up',
  DELIVERED: 'Delivered',
});

export const ORDER_STATUS_SEQUENCE = Object.freeze([
  ORDER_STATUS.PENDING,
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PICKED_UP,
  ORDER_STATUS.DELIVERED,
]);

export const NEXT_STATUS_MAP = Object.freeze({
  [ORDER_STATUS.PENDING]: ORDER_STATUS.ACCEPTED,
  [ORDER_STATUS.ACCEPTED]: ORDER_STATUS.PICKED_UP,
  [ORDER_STATUS.PICKED_UP]: ORDER_STATUS.DELIVERED,
});

export const ORDER_ACTION_LABELS = Object.freeze({
  [ORDER_STATUS.PENDING]: 'Accept Order',
  [ORDER_STATUS.ACCEPTED]: 'Confirm Pickup',
  [ORDER_STATUS.PICKED_UP]: 'Mark Delivered',
});

export const ORDER_FILTERS = Object.freeze({
  ALL: 'All',
  PENDING: 'Pending',
  ACTIVE: 'Active',
  DELIVERED: 'Delivered',
});

export const ORDER_FILTER_LIST = Object.freeze([
  ORDER_FILTERS.ALL,
  ORDER_FILTERS.PENDING,
  ORDER_FILTERS.ACTIVE,
  ORDER_FILTERS.DELIVERED,
]);

export const NAV_TABS = Object.freeze({
  ORDERS: 'orders',
  EARNINGS: 'earnings',
  METRICS: 'metrics',
});

/** Canonical incentive tiers from design.md */
export const INCENTIVE_TIERS = Object.freeze([
  { id: 'tier-1', label: 'Bronze Streak', minOrders: 4, bonus: 120 },
  { id: 'tier-2', label: 'Silver Rush', minOrders: 7, bonus: 250 },
  { id: 'tier-3', label: 'Gold Peak', minOrders: 10, bonus: 450 },
]);

export const DAILY_TIME_SLOTS = Object.freeze([
  { label: '9–11 AM', startHour: 9, endHour: 11 },
  { label: '11–1 PM', startHour: 11, endHour: 13 },
  { label: '1–3 PM', startHour: 13, endHour: 15 },
  { label: '3–5 PM', startHour: 15, endHour: 17 },
  { label: '5–7 PM', startHour: 17, endHour: 19 },
  { label: '7–9 PM', startHour: 19, endHour: 21 },
  { label: '9–11 PM', startHour: 21, endHour: 24 },
]);

export const PARTNER_PROFILE = Object.freeze({
  name: 'Tanmay Dey',
  partnerId: 'ZMP-48291',
  zone: 'Salt Lake & New Town',
  vehicle: 'Electric Scooter',
  initials: 'TD',
});

export const DELIVERY_ZONES = Object.freeze([
  { id: 'kolkata-saltlake', name: 'Salt Lake, Kolkata', etaOffset: 0, distanceKmBase: 2.2 },
  { id: 'kolkata-newtown', name: 'New Town, Kolkata', etaOffset: 4, distanceKmBase: 3.1 },
  { id: 'kolkata-parkstreet', name: 'Park Street, Kolkata', etaOffset: -2, distanceKmBase: 1.8 },
  { id: 'kolkata-ballygunge', name: 'Ballygunge, Kolkata', etaOffset: 3, distanceKmBase: 2.9 },
  { id: 'kolkata-dumdum', name: 'Dum Dum, Kolkata', etaOffset: 7, distanceKmBase: 4.5 },
  { id: 'kolkata-howrah', name: 'Howrah, Kolkata', etaOffset: 9, distanceKmBase: 5.2 },
]);

export const PROMO_COUPONS = Object.freeze({
  SAVE100: { code: 'SAVE100', type: 'flat', value: 100, minSubtotal: 299, label: '₹100 OFF on ₹299+' },
  WELCOME30: { code: 'WELCOME30', type: 'percent', value: 30, maxDiscount: 150, minSubtotal: 199, label: '30% OFF up to ₹150' },
  FLAT50: { code: 'FLAT50', type: 'percent', value: 50, maxDiscount: 120, minSubtotal: 159, label: 'FLAT 50% OFF up to ₹120' },
});

export const PROJECT_META = Object.freeze({
  name: 'crave ✦ & FleetPulse',
  headline: 'crave ✦ — Live Food Delivery Ecosystem',
  tagline: 'From sizzling wok to your doorstep, live.',
  description:
    'A local-first, 3-sided food delivery ecosystem combining an animated customer storefront, Chef Studio recipe inventory console, and FleetPulse rider decision cockpit with True Profit, COD Guard, Offline Outbox, Dexie.js IndexedDB, Leaflet GPS, and OSRM road routing.',
  author: 'Tanmay Dey',
  handle: 'iamGeniusORG',
  program: 'Internvia Web Development Internship · Step 1',
  liveUrl: 'https://crave-fleetpulse.vercel.app',
  repoUrl: 'https://github.com/IamGeniusORG/Internvia_DeliveryDashboard',
  previewImage: '/images/share-preview.jpg',
  previewAlt:
    'crave live food delivery ecosystem landing hero showing animated Kolkata Chicken Biryani showcase, Chef Studio, and FleetPulse Rider App CTAs',
  stack: Object.freeze([
    'React 18',
    'Vite 6',
    'Tailwind CSS',
    'Dexie.js (IndexedDB)',
    'Framer Motion',
    'PWA Ready',
    'Leaflet + OSRM',
    'BroadcastChannel',
  ]),
});
