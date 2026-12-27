import {
  APP_MODES,
  NAV_TABS,
  ORDER_FILTERS,
  ORDER_STATUS,
  PARTNER_PROFILE,
} from '@/utils/constants';
import {
  canAdvanceOrder,
  canEditOrderContact,
  canExecuteMove,
  canSkipOrder,
  createTimelineEntry,
  getRiderById,
  getRoleProfile,
  isCashPayment,
  legacyStatusToStage,
  normalizeOrderRecord,
  ORDER_STAGES,
  resolvePaymentStatusOnDelivery,
  STAGE_TO_LEGACY_STATUS,
} from '@/shared/orderWorkflow';
import { createSeedState } from '@/data/mockData';

export const ACTION_TYPES = Object.freeze({
  TOGGLE_ONLINE: 'TOGGLE_ONLINE',
  TOGGLE_KITCHEN_OPEN: 'TOGGLE_KITCHEN_OPEN',
  SET_STAFF_ROLE: 'SET_STAFF_ROLE',
  SET_ACTIVE_RIDER: 'SET_ACTIVE_RIDER',
  EXECUTE_WORKFLOW_MOVE: 'EXECUTE_WORKFLOW_MOVE',
  UPDATE_ORDER_CONTACT: 'UPDATE_ORDER_CONTACT',
  ADVANCE_ORDER_STATUS: 'ADVANCE_ORDER_STATUS',
  MARK_ARRIVED_AT_PICKUP: 'MARK_ARRIVED_AT_PICKUP',
  DEPOSIT_COD_CASH: 'DEPOSIT_COD_CASH',
  REJECT_ORDER: 'REJECT_ORDER',
  PLACE_ORDER: 'PLACE_ORDER',
  RATE_ORDER: 'RATE_ORDER',
  ADD_ORDER_TIP: 'ADD_ORDER_TIP',
  PUSH_NOTIFICATIONS: 'PUSH_NOTIFICATIONS',
  MARK_NOTIFICATIONS_READ: 'MARK_NOTIFICATIONS_READ',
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
  kitchenOpen: true,
  activeStaffRole: 'delivery',
  activeRiderId: 'rider-tanmay',
  codDepositedAmount: 0,
  notifications: [],
  ...persistedData,
  appMode: APP_MODES.LANDING,
  activeTab: NAV_TABS.ORDERS,
  activeFilter: ORDER_FILTERS.ALL,
  toasts: [],
});

export const dashboardReducer = (state, action) => {
  switch (action.type) {
    case ACTION_TYPES.TOGGLE_ONLINE: {
      const nextOnline = !state.isOnline;
      return {
        ...state,
        isOnline: nextOnline,
        shiftStartedAt: nextOnline
          ? state.shiftStartedAt || action.payload?.nowIso || new Date().toISOString()
          : state.shiftStartedAt,
      };
    }

    case ACTION_TYPES.TOGGLE_KITCHEN_OPEN:
      return {
        ...state,
        kitchenOpen: !(state.kitchenOpen ?? true),
      };

    case ACTION_TYPES.SET_STAFF_ROLE:
      return {
        ...state,
        activeStaffRole: action.payload,
      };

    case ACTION_TYPES.SET_ACTIVE_RIDER:
      return {
        ...state,
        activeRiderId: action.payload,
      };

    case ACTION_TYPES.PLACE_ORDER: {
      const rawOrder = action.payload;
      if (!rawOrder || !rawOrder.id) return state;
      if (
        rawOrder.idempotencyKey &&
        state.orders.some((order) => order.idempotencyKey === rawOrder.idempotencyKey)
      ) {
        return state;
      }
      const newOrder = normalizeOrderRecord(rawOrder);
      return {
        ...state,
        orders: [newOrder, ...state.orders],
      };
    }

    case ACTION_TYPES.EXECUTE_WORKFLOW_MOVE: {
      const {
        orderId,
        targetStage,
        role = state.activeStaffRole || 'delivery',
        actorId = state.activeRiderId || 'rider-tanmay',
        riderId = null,
        nowIso,
      } = action.payload;

      const targetOrder = state.orders.find((order) => order.id === orderId);
      const check = canExecuteMove(targetOrder, targetStage, role, actorId, riderId);
      if (!check.allowed) return state;

      const { move } = check;
      const roleProfile = getRoleProfile(role);
      const actorName =
        role === 'delivery'
          ? getRiderById(actorId)?.name ?? PARTNER_PROFILE.name
          : roleProfile.person;
      const timestamp = nowIso ?? new Date().toISOString();

      const updatedOrders = state.orders.map((order) => {
        if (order.id !== orderId) return order;
        const baseTimeline = Array.isArray(order.timeline) ? order.timeline : [];
        const assignedRider = riderId ? getRiderById(riderId) : null;
        const nextStatus = STAGE_TO_LEGACY_STATUS[targetStage] ?? order.status;

        let actionText = move.timelineLabel;
        if (move.requiresRider && assignedRider) {
          actionText = `${move.timelineLabel} → ${assignedRider.name}`;
        }
        if (targetStage === ORDER_STAGES.DELIVERED && isCashPayment(order)) {
          actionText = 'Delivered · cash marked paid';
        }
        if (targetStage === ORDER_STAGES.PICKED_UP && order.arrivedAtRestaurantAt) {
          const arrivedMs = new Date(order.arrivedAtRestaurantAt).getTime();
          const pickMs = new Date(timestamp).getTime();
          if (Number.isFinite(arrivedMs) && Number.isFinite(pickMs) && pickMs >= arrivedMs) {
            const waitedMins = Math.max(1, Math.round((pickMs - arrivedMs) / 60000));
            actionText = `Picked up after ${waitedMins}m kitchen wait`;
          }
        }

        const basePatch = {
          ...order,
          stage: targetStage,
          status: nextStatus,
          assignedRiderId: move.requiresRider
            ? riderId
            : order.assignedRiderId,
          timeline: [
            ...baseTimeline,
            createTimelineEntry({
              action: actionText,
              actor: actorName,
              role: roleProfile.label,
              timestamp,
            }),
          ],
        };

        if (targetStage === ORDER_STAGES.DELIVERED) {
          const { actualMins, rating } = getDeterministicCompletionMeta(order);
          const settled = resolvePaymentStatusOnDelivery(basePatch);
          return {
            ...settled,
            deliveredAt: timestamp,
            actualMins,
            rating: order.rating ?? rating,
          };
        }

        if (targetStage === ORDER_STAGES.CANCELLED) {
          return {
            ...basePatch,
            deliveredAt: timestamp,
          };
        }

        return basePatch;
      });

      return {
        ...state,
        orders: updatedOrders,
        rejectedCount:
          targetStage === ORDER_STAGES.CANCELLED
            ? state.rejectedCount + 1
            : state.rejectedCount,
      };
    }

    case ACTION_TYPES.UPDATE_ORDER_CONTACT: {
      const {
        orderId,
        dropoffAddress,
        contactPhone,
        deliveryNote,
        role = state.activeStaffRole || 'call_center',
        nowIso,
      } = action.payload;

      const targetOrder = state.orders.find((order) => order.id === orderId);
      if (!canEditOrderContact(targetOrder, role)) return state;
      if (!String(dropoffAddress || '').trim()) return state;

      const roleProfile = getRoleProfile(role);
      const timestamp = nowIso ?? new Date().toISOString();

      return {
        ...state,
        orders: state.orders.map((order) => {
          if (order.id !== orderId) return order;
          const baseTimeline = Array.isArray(order.timeline) ? order.timeline : [];
          return {
            ...order,
            dropoffAddress: dropoffAddress.trim(),
            contactPhone: String(contactPhone || '').trim() || order.contactPhone,
            deliveryNote: String(deliveryNote ?? order.deliveryNote ?? '').trim(),
            timeline: [
              ...baseTimeline,
              createTimelineEntry({
                action: 'Contact details updated',
                actor: roleProfile.person,
                role: roleProfile.label,
                timestamp,
              }),
            ],
          };
        }),
      };
    }

    case ACTION_TYPES.RATE_ORDER: {
      const { orderId, rating, tipDelta = 0, nowIso } = action.payload;
      const safeRating = Math.max(1, Math.min(5, Number(rating) || 5));
      const safeTipDelta = Math.max(0, Number(tipDelta) || 0);
      const timestamp = nowIso ?? new Date().toISOString();
      return {
        ...state,
        orders: state.orders.map((order) => {
          if (order.id !== orderId) return order;
          const prevTimeline = Array.isArray(order.timeline) ? order.timeline : [];
          const tipNote = safeTipDelta > 0 ? ` + ₹${safeTipDelta} tip` : '';
          return {
            ...order,
            rating: safeRating,
            tip: (order.tip ?? 0) + safeTipDelta,
            timeline: [
              ...prevTimeline,
              createTimelineEntry({
                action: `Customer rated ${safeRating.toFixed(1)}★${tipNote}`,
                actor: order.customerName || 'Customer',
                role: 'Customer',
                timestamp,
              }),
            ],
          };
        }),
      };
    }

    case ACTION_TYPES.ADD_ORDER_TIP: {
      const { orderId, tipAmount, nowIso } = action.payload;
      const safeTip = Math.max(0, Number(tipAmount) || 0);
      if (safeTip <= 0) return state;
      const timestamp = nowIso ?? new Date().toISOString();
      return {
        ...state,
        orders: state.orders.map((order) => {
          if (order.id !== orderId) return order;
          const prevTimeline = Array.isArray(order.timeline) ? order.timeline : [];
          return {
            ...order,
            tip: (order.tip ?? 0) + safeTip,
            timeline: [
              ...prevTimeline,
              createTimelineEntry({
                action: `Customer added ₹${safeTip} tip`,
                actor: order.customerName || 'Customer',
                role: 'Customer',
                timestamp,
              }),
            ],
          };
        }),
      };
    }

    case ACTION_TYPES.PUSH_NOTIFICATIONS: {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      if (incoming.length === 0) return state;
      return {
        ...state,
        notifications: [...incoming, ...(state.notifications ?? [])].slice(0, 25),
      };
    }

    case ACTION_TYPES.MARK_NOTIFICATIONS_READ:
      return {
        ...state,
        notifications: (state.notifications ?? []).map((n) => ({
          ...n,
          unread: false,
        })),
      };

    case ACTION_TYPES.SYNC_EXTERNAL_STATE: {
      const incoming = action.payload;
      if (!incoming || !Array.isArray(incoming.orders)) return state;
      return {
        ...state,
        isOnline: incoming.isOnline,
        kitchenOpen:
          typeof incoming.kitchenOpen === 'boolean'
            ? incoming.kitchenOpen
            : state.kitchenOpen,
        activeStaffRole: incoming.activeStaffRole || state.activeStaffRole,
        activeRiderId: incoming.activeRiderId || state.activeRiderId,
        shiftStartedAt: incoming.shiftStartedAt ?? state.shiftStartedAt ?? null,
        orders: incoming.orders.map(normalizeOrderRecord),
        rejectedCount: incoming.rejectedCount,
        dailyTargetOrders: incoming.dailyTargetOrders,
        weeklyEarnings: incoming.weeklyEarnings,
        notifications: Array.isArray(incoming.notifications)
          ? incoming.notifications
          : state.notifications,
      };
    }

    case ACTION_TYPES.ADVANCE_ORDER_STATUS: {
      const { orderId, nowIso } = action.payload;
      const targetOrder = state.orders.find((order) => order.id === orderId);
      const check = canAdvanceOrder(targetOrder, state.isOnline);
      if (!check.allowed) return state;

      const { transition } = check;
      const nextStatus = transition.to;
      const nextStage = legacyStatusToStage(nextStatus, true);
      const timestamp = nowIso ?? new Date().toISOString();

      const updatedOrders = state.orders.map((order) => {
        if (order.id !== orderId) return order;
        const baseTimeline = Array.isArray(order.timeline) ? order.timeline : [];
        if (nextStatus === ORDER_STATUS.DELIVERED) {
          const { actualMins, rating } = getDeterministicCompletionMeta(order);
          const settled = resolvePaymentStatusOnDelivery(order);
          const actionText = isCashPayment(order)
            ? 'Delivered · cash marked paid'
            : transition.timelineLabel;
          return {
            ...settled,
            stage: ORDER_STAGES.DELIVERED,
            status: nextStatus,
            assignedRiderId: order.assignedRiderId || state.activeRiderId || 'rider-tanmay',
            deliveredAt: timestamp,
            actualMins,
            rating: order.rating ?? rating,
            timeline: [
              ...baseTimeline,
              createTimelineEntry({
                action: actionText,
                actor: PARTNER_PROFILE.name,
                role: 'Rider',
                timestamp,
              }),
            ],
          };
        }
        return {
          ...order,
          stage: nextStage,
          status: nextStatus,
          assignedRiderId: order.assignedRiderId || state.activeRiderId || 'rider-tanmay',
          timeline: [
            ...baseTimeline,
            createTimelineEntry({
              action: transition.timelineLabel,
              actor: PARTNER_PROFILE.name,
              role: 'Rider',
              timestamp,
            }),
          ],
        };
      });

      return {
        ...state,
        orders: updatedOrders,
      };
    }

    case ACTION_TYPES.MARK_ARRIVED_AT_PICKUP: {
      const { orderId, nowIso } = action.payload;
      const targetOrder = state.orders.find((order) => order.id === orderId);
      if (!targetOrder) return state;
      if (targetOrder.arrivedAtRestaurantAt) return state;
      const timestamp = nowIso ?? new Date().toISOString();
      const rider = getRiderById(targetOrder.assignedRiderId) ?? { name: PARTNER_PROFILE.name };

      return {
        ...state,
        orders: state.orders.map((order) => {
          if (order.id !== orderId) return order;
          const baseTimeline = Array.isArray(order.timeline) ? order.timeline : [];
          return {
            ...order,
            arrivedAtRestaurantAt: timestamp,
            timeline: [
              ...baseTimeline,
              createTimelineEntry({
                action: 'Arrived at pickup counter',
                actor: rider.name,
                role: 'Rider',
                timestamp,
              }),
            ],
          };
        }),
      };
    }

    case ACTION_TYPES.DEPOSIT_COD_CASH: {
      const { amount = 0 } = action.payload ?? {};
      const safeAmount = Math.max(0, Number(amount) || 0);
      if (safeAmount <= 0) return state;
      return {
        ...state,
        codDepositedAmount: (Number(state.codDepositedAmount) || 0) + safeAmount,
      };
    }

    case ACTION_TYPES.REJECT_ORDER: {
      const { orderId } = action.payload;
      const targetOrder = state.orders.find((order) => order.id === orderId);
      if (!canSkipOrder(targetOrder).allowed) {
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
        codDepositedAmount: 0,
        appMode: state.appMode,
      };

    default:
      return state;
  }
};
