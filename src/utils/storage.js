import {
  CART_STORAGE_KEY,
  ORDER_STATUS,
  STORAGE_KEY,
  STORAGE_VERSION,
  USER_STORAGE_KEY,
} from '@/utils/constants';
import { normalizeOrderRecord } from '@/shared/orderWorkflow';

const VALID_STATUSES = new Set(Object.values(ORDER_STATUS));

const isValidOrder = (order) =>
  Boolean(
    order &&
      typeof order === 'object' &&
      typeof order.id === 'string' &&
      typeof order.restaurantName === 'string' &&
      typeof order.baseFare === 'number' &&
      VALID_STATUSES.has(order.status)
  );

export const isValidDashboardPayload = (payload) =>
  Boolean(
    payload &&
      typeof payload === 'object' &&
      payload.version === STORAGE_VERSION &&
      typeof payload.isOnline === 'boolean' &&
      Array.isArray(payload.orders) &&
      payload.orders.every(isValidOrder) &&
      typeof payload.rejectedCount === 'number' &&
      typeof payload.dailyTargetOrders === 'number' &&
      Array.isArray(payload.weeklyEarnings)
  );

export const loadDashboardState = (fallbackState) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallbackState;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallbackState;
    const parsed = JSON.parse(raw);
    if (!isValidDashboardPayload(parsed)) {
      return fallbackState;
    }
    return {
      ...parsed,
      kitchenOpen: typeof parsed.kitchenOpen === 'boolean' ? parsed.kitchenOpen : true,
      activeStaffRole: parsed.activeStaffRole || 'delivery',
      activeRiderId: parsed.activeRiderId || 'rider-tanmay',
      codDepositedAmount: Number.isFinite(Number(parsed.codDepositedAmount))
        ? Math.max(0, Number(parsed.codDepositedAmount))
        : 0,
      shiftStartedAt: parsed.shiftStartedAt ?? fallbackState.shiftStartedAt ?? null,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      orders: parsed.orders.map(normalizeOrderRecord),
    };
  } catch {
    return fallbackState;
  }
};

export const saveDashboardState = (state) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const payload = {
      version: STORAGE_VERSION,
      isOnline: state.isOnline,
      kitchenOpen: typeof state.kitchenOpen === 'boolean' ? state.kitchenOpen : true,
      activeStaffRole: state.activeStaffRole || 'delivery',
      activeRiderId: state.activeRiderId || 'rider-tanmay',
      codDepositedAmount: Math.max(0, Number(state.codDepositedAmount) || 0),
      shiftStartedAt: state.shiftStartedAt ?? null,
      orders: state.orders,
      rejectedCount: state.rejectedCount,
      dailyTargetOrders: state.dailyTargetOrders,
      weeklyEarnings: state.weeklyEarnings,
      notifications: Array.isArray(state.notifications) ? state.notifications.slice(0, 25) : [],
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
};

export const clearDashboardState = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
};

export const loadJsonKey = (key, fallback) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const saveJsonKey = (key, value) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const loadCartState = () =>
  loadJsonKey(CART_STORAGE_KEY, {
    restaurantId: null,
    restaurantName: '',
    restaurantAddress: '',
    items: [],
  });

export const saveCartState = (cart) => saveJsonKey(CART_STORAGE_KEY, cart);

export const loadUserState = () => loadJsonKey(USER_STORAGE_KEY, null);
export const saveUserState = (user) => saveJsonKey(USER_STORAGE_KEY, user);
