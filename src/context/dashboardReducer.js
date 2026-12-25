import {
  APP_MODES,
  NAV_TABS,
  NEXT_STATUS_MAP,
  ORDER_FILTERS,
  ORDER_STATUS,
} from '@/utils/constants';
import { createSeedState } from '@/data/mockData';

export const ACTION_TYPES = Object.freeze({
  TOGGLE_ONLINE: 'TOGGLE_ONLINE',
  ADVANCE_ORDER_STATUS: 'ADVANCE_ORDER_STATUS',
  REJECT_ORDER: 'REJECT_ORDER',
  PLACE_ORDER: 'PLACE_ORDER',
  RATE_ORDER: 'RATE_ORDER',
  SYNC_EXTERNAL_STATE: 'SYNC_EXTERNAL_STATE',
  SET_APP_MODE: 'SET_APP_MODE',
  SET_ACTIVE_TAB: 'SET_ACTIVE_TAB',
  SET_ORDER_FILTER: 'SET_ORDER_FILTER',
  ADD_TOAST: 'ADD_TOAST',
  DISMISS_TOAST: 'DISMISS_TOAST',
  RESET_DEMO_DATA: 'RESET_DEMO_DATA',
});

const getDeterministicCompletionMeta = (order) => {
  const numericSuffix = Number.parseInt(order.id.replace(/\D/g, ''), 10) || 0;
  const offset = (numericSuffix % 5) - 3; // -3 to +1 mins relative to ETA
  const actualMins = Math.max(8, order.estimatedMins + offset);
  const rating = actualMins <= order.estimatedMins ? 5.0 : 4.7;
  return { actualMins, rating };
};

export const createInitialState = (persistedData) => ({
  ...persistedData,
  appMode: APP_MODES.LANDING,
  activeTab: NAV_TABS.ORDERS,
  activeFilter: ORDER_FILTERS.ALL,
  toasts: [],
});

export const dashboardReducer = (state, action) => {
  switch (action.type) {
    case ACTION_TYPES.TOGGLE_ONLINE:
      return {
        ...state,
        isOnline: !state.isOnline,
      };

    case ACTION_TYPES.PLACE_ORDER: {
      const newOrder = action.payload;
      if (!newOrder || !newOrder.id) return state;
      return {
        ...state,
        orders: [newOrder, ...state.orders],
      };
    }

    case ACTION_TYPES.RATE_ORDER: {
      const { orderId, rating } = action.payload;
      const safeRating = Math.max(1, Math.min(5, Number(rating) || 5));
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === orderId ? { ...order, rating: safeRating } : order
        ),
      };
    }

    case ACTION_TYPES.SYNC_EXTERNAL_STATE: {
      const incoming = action.payload;
      if (!incoming || !Array.isArray(incoming.orders)) return state;
      return {
        ...state,
        isOnline: incoming.isOnline,
        orders: incoming.orders,
        rejectedCount: incoming.rejectedCount,
        dailyTargetOrders: incoming.dailyTargetOrders,
        weeklyEarnings: incoming.weeklyEarnings,
      };
    }

    case ACTION_TYPES.ADVANCE_ORDER_STATUS: {
      const { orderId, nowIso } = action.payload;
      const targetOrder = state.orders.find((order) => order.id === orderId);
      if (!targetOrder) return state;

      const nextStatus = NEXT_STATUS_MAP[targetOrder.status];
      if (!nextStatus) return state;

      // Guard: accepting a new Pending order is blocked while Offline.
      if (targetOrder.status === ORDER_STATUS.PENDING && !state.isOnline) {
        return state;
      }

      const timestamp = nowIso ?? new Date().toISOString();

      const updatedOrders = state.orders.map((order) => {
        if (order.id !== orderId) return order;
        if (nextStatus === ORDER_STATUS.DELIVERED) {
          const { actualMins, rating } = getDeterministicCompletionMeta(order);
          return {
            ...order,
            status: nextStatus,
            deliveredAt: timestamp,
            actualMins,
            rating: order.rating ?? rating,
          };
        }
        return { ...order, status: nextStatus };
      });

      return {
        ...state,
        orders: updatedOrders,
      };
    }

    case ACTION_TYPES.REJECT_ORDER: {
      const { orderId } = action.payload;
      const targetOrder = state.orders.find((order) => order.id === orderId);
      if (!targetOrder || targetOrder.status !== ORDER_STATUS.PENDING) {
        return state;
      }

      return {
        ...state,
        orders: state.orders.filter((order) => order.id !== orderId),
        rejectedCount: state.rejectedCount + 1,
      };
    }

    case ACTION_TYPES.SET_APP_MODE:
      return {
        ...state,
        appMode: action.payload,
      };

    case ACTION_TYPES.SET_ACTIVE_TAB:
      return {
        ...state,
        activeTab: action.payload,
      };

    case ACTION_TYPES.SET_ORDER_FILTER:
      return {
        ...state,
        activeFilter: action.payload,
      };

    case ACTION_TYPES.ADD_TOAST:
      return {
        ...state,
        toasts: [...state.toasts.slice(-2), action.payload],
      };

    case ACTION_TYPES.DISMISS_TOAST:
      return {
        ...state,
        toasts: state.toasts.filter((toast) => toast.id !== action.payload),
      };

    case ACTION_TYPES.RESET_DEMO_DATA:
      return {
        ...createInitialState(action.payload ?? createSeedState()),
        appMode: state.appMode,
      };

    default:
      return state;
  }
};
