import { ORDER_STATUS, PARTNER_PROFILE } from '@/utils/constants';

/**
 * Ember Kitchen–inspired multi-role order workflow engine (adapted for local-first web).
 * Single source of truth for:
 *  - 6 team roles & rider roster
 *  - 7 canonical internal stages mapped bidirectionally to legacy 4-step status
 *  - Declarative WORKFLOW_MOVES guard table
 *  - Least-busy-first rider load balancer
 *  - 3-group staff queue classifier (Needs You / Waiting / Completed 24h)
 *  - Order ETA arithmetic & diff-based notification detector
 */

export const TEAM_ROLES = Object.freeze([
  {
    id: 'delivery',
    label: 'Rider',
    person: PARTNER_PROFILE.name,
    shortLabel: 'Rider · Tanmay',
    desc: 'Picks up packed orders, rides to door, collects COD cash',
  },
  {
    id: 'call_center',
    label: 'Call Center',
    person: 'Nadia Rahman',
    shortLabel: 'Call Center · Nadia',
    desc: 'Verifies address/phone and confirms incoming orders',
  },
  {
    id: 'packer',
    label: 'Packer',
    person: 'Leo Park',
    shortLabel: 'Kitchen/Packer · Leo',
    desc: 'Prepares dishes, ticks items into the bag, marks packed',
  },
  {
    id: 'warehouse',
    label: 'Dispatch',
    person: 'Sam Okafor',
    shortLabel: 'Dispatch · Sam',
    desc: 'Assigns packed orders to the least-busy active rider',
  },
  {
    id: 'admin',
    label: 'Admin',
    person: 'Manager Desk',
    shortLabel: 'Admin · All',
    desc: 'Full visibility & control across every stage + kitchen switch',
  },
]);

export const RIDER_ROSTER = Object.freeze([
  {
    id: 'rider-tanmay',
    name: PARTNER_PROFILE.name,
    phone: '+91 98300 48291',
    vehicle: 'Electric Scooter',
    zone: 'Salt Lake & New Town',
    initials: 'TD',
    isActive: true,
    isCurrentUser: true,
  },
  {
    id: 'rider-marco',
    name: 'Marco Rossi',
    phone: '+91 98301 55219',
    vehicle: 'Motorbike',
    zone: 'Salt Lake Sector 5',
    initials: 'MR',
    isActive: true,
    isCurrentUser: false,
  },
  {
    id: 'rider-kabir',
    name: 'Kabir Sen',
    phone: '+91 98302 77810',
    vehicle: 'Electric Scooter',
    zone: 'New Town Action Area 1',
    initials: 'KS',
    isActive: true,
    isCurrentUser: false,
  },
  {
    id: 'rider-riya',
    name: 'Riya Das',
    phone: '+91 98303 66402',
    vehicle: 'E-Bike',
    zone: 'Park Street & Ballygunge',
    initials: 'RD',
    isActive: true,
    isCurrentUser: false,
  },
]);

export const getRoleProfile = (roleId) =>
  TEAM_ROLES.find((role) => role.id === roleId) ?? TEAM_ROLES[0];

export const getRiderById = (riderId) =>
  RIDER_ROSTER.find((rider) => rider.id === riderId) ?? null;

export const ORDER_STAGES = Object.freeze({
  PLACED: 'placed',
  CONFIRMED: 'confirmed',
  PACKED: 'packed',
  ASSIGNED: 'assigned',
  PICKED_UP: 'picked_up',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

export const STAGE_LABELS = Object.freeze({
  [ORDER_STAGES.PLACED]: 'New Order',
  [ORDER_STAGES.CONFIRMED]: 'Confirmed',
  [ORDER_STAGES.PACKED]: 'Packed',
  [ORDER_STAGES.ASSIGNED]: 'Rider Assigned',
  [ORDER_STAGES.PICKED_UP]: 'Out for Delivery',
  [ORDER_STAGES.DELIVERED]: 'Delivered',
  [ORDER_STAGES.CANCELLED]: 'Cancelled',
});

export const STAGE_TO_LEGACY_STATUS = Object.freeze({
  [ORDER_STAGES.PLACED]: ORDER_STATUS.PENDING,
  [ORDER_STAGES.CONFIRMED]: ORDER_STATUS.PENDING,
  [ORDER_STAGES.PACKED]: ORDER_STATUS.PENDING,
  [ORDER_STAGES.ASSIGNED]: ORDER_STATUS.ACCEPTED,
  [ORDER_STAGES.PICKED_UP]: ORDER_STATUS.PICKED_UP,
  [ORDER_STAGES.DELIVERED]: ORDER_STATUS.DELIVERED,
  [ORDER_STAGES.CANCELLED]: ORDER_STATUS.PENDING,
});

export const CUSTOMER_TRACKING_STEPS = Object.freeze([
  { id: 'placed', label: 'Placed' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'on_the_way', label: 'On the way' },
  { id: 'delivered', label: 'Delivered' },
]);

export const stageToCustomerStepIndex = (stage) => {
  switch (stage) {
    case ORDER_STAGES.PLACED:
      return 0;
    case ORDER_STAGES.CONFIRMED:
      return 1;
    case ORDER_STAGES.PACKED:
    case ORDER_STAGES.ASSIGNED:
      return 2;
    case ORDER_STAGES.PICKED_UP:
      return 3;
    case ORDER_STAGES.DELIVERED:
      return 4;
    default:
      return 0;
  }
};

export const legacyStatusToStage = (status, hasRider = false) => {
  switch (status) {
    case ORDER_STATUS.DELIVERED:
      return ORDER_STAGES.DELIVERED;
    case ORDER_STATUS.PICKED_UP:
      return ORDER_STAGES.PICKED_UP;
    case ORDER_STATUS.ACCEPTED:
      return ORDER_STAGES.ASSIGNED;
    case ORDER_STATUS.PENDING:
    default:
      return hasRider ? ORDER_STAGES.PACKED : ORDER_STAGES.PLACED;
  }
};

/**
 * Legacy 4-step transitions table kept exported for backward compatibility
 * with existing tests and FleetPulse quick-advance calls.
 */
export const ORDER_TRANSITIONS = Object.freeze([
  {
    from: ORDER_STATUS.PENDING,
    to: ORDER_STATUS.ACCEPTED,
    label: 'Accept Order',
    timelineLabel: 'Order accepted',
    requiresOnline: true,
    danger: false,
  },
  {
    from: ORDER_STATUS.ACCEPTED,
    to: ORDER_STATUS.PICKED_UP,
    label: 'Confirm Pickup',
    timelineLabel: 'Picked up from kitchen',
    requiresOnline: false,
    danger: false,
  },
  {
    from: ORDER_STATUS.PICKED_UP,
    to: ORDER_STATUS.DELIVERED,
    label: 'Mark Delivered',
    timelineLabel: 'Delivered to customer',
    requiresOnline: false,
    danger: false,
  },
]);

/**
 * Declarative multi-role workflow transitions (Ember Kitchen rulebook).
 * Every role button in the UI and every reducer guard reads from this single list.
 */
export const WORKFLOW_MOVES = Object.freeze([
  {
    from: ORDER_STAGES.PLACED,
    to: ORDER_STAGES.CONFIRMED,
    label: 'Confirm Order',
    timelineLabel: 'Order confirmed by phone',
    allowedRoles: ['call_center', 'admin'],
    requiresRider: false,
    danger: false,
  },
  {
    from: ORDER_STAGES.CONFIRMED,
    to: ORDER_STAGES.PACKED,
    label: 'Mark Packed',
    timelineLabel: 'Packed & sealed for dispatch',
    allowedRoles: ['packer', 'admin'],
    requiresRider: false,
    danger: false,
  },
  {
    from: ORDER_STAGES.PACKED,
    to: ORDER_STAGES.ASSIGNED,
    label: 'Assign Rider',
    timelineLabel: 'Rider assigned',
    allowedRoles: ['warehouse', 'admin'],
    requiresRider: true,
    danger: false,
  },
  {
    from: ORDER_STAGES.ASSIGNED,
    to: ORDER_STAGES.ASSIGNED,
    label: 'Reassign Rider',
    timelineLabel: 'Rider reassigned',
    allowedRoles: ['warehouse', 'admin'],
    requiresRider: true,
    danger: false,
  },
  {
    from: ORDER_STAGES.ASSIGNED,
    to: ORDER_STAGES.PICKED_UP,
    label: 'Picked Up',
    timelineLabel: 'Picked up from kitchen',
    allowedRoles: ['delivery', 'admin'],
    requiresRider: false,
    danger: false,
  },
  {
    from: ORDER_STAGES.PICKED_UP,
    to: ORDER_STAGES.DELIVERED,
    label: 'Mark Delivered',
    timelineLabel: 'Delivered to customer',
    allowedRoles: ['delivery', 'admin'],
    requiresRider: false,
    danger: false,
  },
  {
    from: ORDER_STAGES.PLACED,
    to: ORDER_STAGES.CANCELLED,
    label: 'Cancel Order',
    timelineLabel: 'Order cancelled',
    allowedRoles: ['call_center', 'admin'],
    requiresRider: false,
    danger: true,
  },
  {
    from: ORDER_STAGES.CONFIRMED,
    to: ORDER_STAGES.CANCELLED,
    label: 'Cancel Order',
    timelineLabel: 'Order cancelled',
    allowedRoles: ['call_center', 'admin'],
    requiresRider: false,
    danger: true,
  },
  {
    from: ORDER_STAGES.PACKED,
    to: ORDER_STAGES.CANCELLED,
    label: 'Cancel Order',
    timelineLabel: 'Order cancelled',
    allowedRoles: ['admin'],
    requiresRider: false,
    danger: true,
  },
  {
    from: ORDER_STAGES.ASSIGNED,
    to: ORDER_STAGES.CANCELLED,
    label: 'Cancel Order',
    timelineLabel: 'Order cancelled',
    allowedRoles: ['admin'],
    requiresRider: false,
    danger: true,
  },
]);

export const getAllowedMoves = (
  order,
  role = 'delivery',
  actorId = 'rider-tanmay',
  isOnline = true
) => {
  if (!order) return [];
  const stage = order.stage ?? legacyStatusToStage(order.status, Boolean(order.assignedRiderId));
  if (stage === ORDER_STAGES.DELIVERED || stage === ORDER_STAGES.CANCELLED) {
    return [];
  }

  return WORKFLOW_MOVES.filter((move) => {
    if (move.from !== stage) return false;
    if (role !== 'admin' && !move.allowedRoles.includes(role)) return false;
    // Delivery riders can ONLY act on orders assigned to them.
    if (role === 'delivery' && order.assignedRiderId && order.assignedRiderId !== actorId) {
      return false;
    }
    if (role === 'delivery' && !order.assignedRiderId) {
      return false;
    }
    return true;
  }).map((move) => ({
    ...move,
    disabled: move.to === ORDER_STAGES.PICKED_UP && role === 'delivery' && !isOnline,
    disabledReason:
      move.to === ORDER_STAGES.PICKED_UP && role === 'delivery' && !isOnline
        ? 'Go online to start deliveries.'
        : null,
  }));
};

export const canExecuteMove = (order, targetStage, role, actorId, riderId = null) => {
  if (!order) return { allowed: false, reason: 'Order not found.' };
  const stage = order.stage ?? legacyStatusToStage(order.status, Boolean(order.assignedRiderId));
  if (stage === ORDER_STAGES.DELIVERED) {
    return { allowed: false, reason: 'This order is already delivered.' };
  }
  if (stage === ORDER_STAGES.CANCELLED) {
    return { allowed: false, reason: 'This order was cancelled.' };
  }

  const move = WORKFLOW_MOVES.find(
    (entry) => entry.from === stage && entry.to === targetStage
  );
  if (!move) {
    return {
      allowed: false,
      reason: `This order is ${STAGE_LABELS[stage] ?? stage}. You can't move it to ${STAGE_LABELS[targetStage] ?? targetStage}.`,
    };
  }
  if (role !== 'admin' && !move.allowedRoles.includes(role)) {
    return {
      allowed: false,
      reason: `Only ${move.allowedRoles.join(' / ')} can perform "${move.label}".`,
    };
  }
  if (role === 'delivery' && order.assignedRiderId !== actorId) {
    return {
      allowed: false,
      reason: 'This order is assigned to another rider.',
    };
  }
  if (move.requiresRider && !getRiderById(riderId)) {
    return {
      allowed: false,
      reason: 'Select an active delivery rider first.',
    };
  }
  return { allowed: true, move };
};

export const canEditOrderContact = (order, role) => {
  if (!order) return false;
  if (role !== 'call_center' && role !== 'admin') return false;
  const stage = order.stage ?? legacyStatusToStage(order.status);
  return stage === ORDER_STAGES.PLACED || stage === ORDER_STAGES.CONFIRMED;
};

/**
 * Classifies an order into the Ember 3-group staff queue:
 *   'needs_you' | 'waiting' | 'completed'
 */
export const classifyQueueGroup = (order, role = 'delivery', actorId = 'rider-tanmay') => {
  const stage = order.stage ?? legacyStatusToStage(order.status, Boolean(order.assignedRiderId));
  if (stage === ORDER_STAGES.DELIVERED || stage === ORDER_STAGES.CANCELLED) {
    return 'completed';
  }
  const moves = getAllowedMoves(order, role, actorId, true).filter((m) => !m.danger);
  if (moves.length > 0) return 'needs_you';
  return 'waiting';
};

/**
 * Least-busy-first rider assignment list with active trip counts.
 */
export const getRiderLoadList = (orders = []) => {
  const activeCounts = new Map();
  for (const order of orders) {
    const stage = order.stage ?? legacyStatusToStage(order.status, Boolean(order.assignedRiderId));
    if (
      order.assignedRiderId &&
      (stage === ORDER_STAGES.ASSIGNED || stage === ORDER_STAGES.PICKED_UP)
    ) {
      activeCounts.set(
        order.assignedRiderId,
        (activeCounts.get(order.assignedRiderId) ?? 0) + 1
      );
    }
  }

  return RIDER_ROSTER.filter((rider) => rider.isActive)
    .map((rider) => ({
      ...rider,
      activeCount: activeCounts.get(rider.id) ?? 0,
    }))
    .sort((a, b) => a.activeCount - b.activeCount || a.name.localeCompare(b.name));
};

/**
 * Ember ETA arithmetic:
 *  - Placed/waiting: prep + 12m
 *  - Confirmed/packed/assigned: prep time
 *  - Picked up / on the road: 9m (or remaining order estimate)
 */
export const computeOrderEtaMins = (order) => {
  const basePrep = Math.max(10, (order?.estimatedMins ?? 22) - 8);
  const stage = order?.stage ?? legacyStatusToStage(order?.status);
  if (stage === ORDER_STAGES.PLACED) return basePrep + 12;
  if (stage === ORDER_STAGES.CONFIRMED || stage === ORDER_STAGES.PACKED) return basePrep;
  if (stage === ORDER_STAGES.ASSIGNED) return Math.max(10, basePrep - 2);
  if (stage === ORDER_STAGES.PICKED_UP) return 9;
  return 0;
};

/**
 * Diff-based order change detector for live customer notifications.
 */
export const mergeOrderDiffs = (prevOrders = [], nextOrders = []) => {
  const prevMap = new Map(prevOrders.map((order) => [order.id, order]));
  const changes = [];

  for (const next of nextOrders) {
    const prev = prevMap.get(next.id);
    if (!prev) {
      changes.push({
        id: `diff-${next.id}-new-${Date.now()}`,
        orderId: next.id,
        kind: 'new_order',
        title: `New order ${next.id}`,
        message: `${next.restaurantName} · ${next.customerName}`,
        stage: next.stage,
        timestamp: new Date().toISOString(),
        unread: true,
      });
      continue;
    }

    const stageChanged = prev.stage !== next.stage;
    const paymentChanged = prev.paymentStatus !== next.paymentStatus;
    const riderChanged = prev.assignedRiderId !== next.assignedRiderId;

    if (stageChanged || paymentChanged || riderChanged) {
      const stageLabel = STAGE_LABELS[next.stage] ?? next.status;
      const rider = getRiderById(next.assignedRiderId);
      let message = `${next.restaurantName} moved to ${stageLabel}`;
      if (riderChanged && rider) {
        message = `${rider.name} assigned to ${next.id}`;
      } else if (paymentChanged && next.paymentStatus === PAYMENT_STATUS.PAID) {
        message = `${next.id} marked paid (${stageLabel})`;
      }
      changes.push({
        id: `diff-${next.id}-${next.stage}-${Date.now()}`,
        orderId: next.id,
        kind: 'order_update',
        title: `${next.id} · ${stageLabel}`,
        message,
        stage: next.stage,
        timestamp: new Date().toISOString(),
        unread: true,
      });
    }
  }

  return changes;
};

export const PAYMENT_METHODS = Object.freeze({
  COD: 'cod',
  UPI: 'upi',
  CARD: 'card',
});

export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
});

export const PENDING_ACCEPT_WINDOW_SECS = 90;

export const getTransitionForOrder = (order) => {
  if (!order) return null;
  return ORDER_TRANSITIONS.find((rule) => rule.from === order.status) ?? null;
};

export const canAdvanceOrder = (order, isOnline) => {
  const rule = getTransitionForOrder(order);
  if (!rule) return { allowed: false, reason: 'Order is already completed.' };
  if (rule.requiresOnline && !isOnline) {
    return {
      allowed: false,
      reason: 'Go online to accept incoming delivery requests.',
    };
  }
  return { allowed: true, transition: rule };
};

export const canSkipOrder = (order) => {
  if (!order) return { allowed: false, reason: 'Order not found.' };
  if (order.status !== ORDER_STATUS.PENDING) {
    return {
      allowed: false,
      reason: 'Only incoming pending orders can be skipped.',
    };
  }
  return { allowed: true };
};

export const createTimelineEntry = ({
  action,
  actor = PARTNER_PROFILE.name,
  role = 'Rider',
  timestamp = new Date().toISOString(),
}) => ({
  id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  action,
  actor,
  role,
  timestamp,
});

export const isCashPayment = (order) =>
  String(order?.paymentMethod || '').toLowerCase() === PAYMENT_METHODS.COD;

export const getPaymentLabel = (order) => {
  const method = String(order?.paymentMethod || PAYMENT_METHODS.UPI).toLowerCase();
  if (method === PAYMENT_METHODS.COD) return 'Cash';
  if (method === PAYMENT_METHODS.CARD) return 'Card';
  return 'UPI';
};

export const resolvePaymentStatusOnDelivery = (order) => ({
  ...order,
  paymentStatus: PAYMENT_STATUS.PAID,
});

export const buildFallbackTimeline = (order) => {
  const stage = order.stage ?? legacyStatusToStage(order.status, Boolean(order.assignedRiderId));
  const rider = getRiderById(order.assignedRiderId) ?? RIDER_ROSTER[0];
  const entries = [
    createTimelineEntry({
      action: 'Order placed by customer',
      actor: order.customerName || 'Customer',
      role: 'Customer',
      timestamp: order.createdAt || new Date().toISOString(),
    }),
  ];

  const orderIndex = [
    ORDER_STAGES.PLACED,
    ORDER_STAGES.CONFIRMED,
    ORDER_STAGES.PACKED,
    ORDER_STAGES.ASSIGNED,
    ORDER_STAGES.PICKED_UP,
    ORDER_STAGES.DELIVERED,
  ].indexOf(stage);

  if (orderIndex >= 1) {
    entries.push(
      createTimelineEntry({
        action: 'Order confirmed by phone',
        actor: 'Nadia Rahman',
        role: 'Call Center',
        timestamp: order.createdAt || new Date().toISOString(),
      })
    );
  }
  if (orderIndex >= 2) {
    entries.push(
      createTimelineEntry({
        action: 'Packed & sealed for dispatch',
        actor: 'Leo Park',
        role: 'Packer',
        timestamp: order.createdAt || new Date().toISOString(),
      })
    );
  }
  if (orderIndex >= 3) {
    entries.push(
      createTimelineEntry({
        action: `Assigned to ${rider.name}`,
        actor: 'Sam Okafor',
        role: 'Dispatch',
        timestamp: order.createdAt || new Date().toISOString(),
      })
    );
  }
  if (orderIndex >= 4) {
    entries.push(
      createTimelineEntry({
        action: 'Picked up from kitchen',
        actor: rider.name,
        role: 'Rider',
        timestamp: order.createdAt || new Date().toISOString(),
      })
    );
  }
  if (orderIndex >= 5) {
    entries.push(
      createTimelineEntry({
        action: isCashPayment(order)
          ? 'Delivered · cash collected'
          : 'Delivered to customer',
        actor: rider.name,
        role: 'Rider',
        timestamp: order.deliveredAt || order.createdAt || new Date().toISOString(),
      })
    );
  }
  if (stage === ORDER_STAGES.CANCELLED) {
    entries.push(
      createTimelineEntry({
        action: 'Order cancelled',
        actor: 'Nadia Rahman',
        role: 'Call Center',
        timestamp: order.deliveredAt || order.createdAt || new Date().toISOString(),
      })
    );
  }

  return entries;
};

const getDeterministicPhone = (orderId = '') => {
  const digits = orderId.replace(/\D/g, '').padStart(4, '5').slice(-4);
  return `+91 98300 ${digits}2`;
};

const buildFallbackLineItems = (order) => {
  if (Array.isArray(order.lineItems) && order.lineItems.length > 0) {
    return order.lineItems;
  }
  if (order.orderSummary) {
    return order.orderSummary.split(',').map((raw, idx) => {
      const trimmed = raw.trim();
      const match = trimmed.match(/^(\d+)\s*[x×]\s*(.+)$/i);
      return {
        id: `${order.id}-li-${idx}`,
        name: match ? match[2].trim() : trimmed,
        quantity: match ? Number(match[1]) : 1,
      };
    });
  }
  const count = Math.max(1, order.itemsCount ?? 2);
  return Array.from({ length: Math.min(count, 4) }, (_, idx) => ({
    id: `${order.id}-li-${idx}`,
    name: idx === 0 ? `${order.restaurantName} Signature Box` : `Chef Special Side #${idx}`,
    quantity: 1,
  }));
};

/**
 * Normalizes persisted or seed orders so older localStorage payloads seamlessly
 * gain stage, assignedRiderId, paymentMethod, paymentStatus, lineItems, contactPhone,
 * and audit timeline arrays.
 */
export const normalizeOrderRecord = (order) => {
  if (!order || typeof order !== 'object') return order;
  const paymentMethod = Object.values(PAYMENT_METHODS).includes(
    String(order.paymentMethod || '').toLowerCase()
  )
    ? String(order.paymentMethod).toLowerCase()
    : PAYMENT_METHODS.UPI;

  const stage =
    order.stage && Object.values(ORDER_STAGES).includes(order.stage)
      ? order.stage
      : legacyStatusToStage(order.status, Boolean(order.assignedRiderId));

  const status = STAGE_TO_LEGACY_STATUS[stage] ?? order.status ?? ORDER_STATUS.PENDING;

  const assignedRiderId =
    order.assignedRiderId !== undefined
      ? order.assignedRiderId
      : stage === ORDER_STAGES.ASSIGNED ||
          stage === ORDER_STAGES.PICKED_UP ||
          stage === ORDER_STAGES.DELIVERED
        ? 'rider-tanmay'
        : null;

  const isDelivered = stage === ORDER_STAGES.DELIVERED;
  const paymentStatus = isDelivered
    ? PAYMENT_STATUS.PAID
    : order.paymentStatus === PAYMENT_STATUS.PAID || paymentMethod !== PAYMENT_METHODS.COD
      ? PAYMENT_STATUS.PAID
      : PAYMENT_STATUS.PENDING;

  const lineItems = buildFallbackLineItems(order);

  const timeline =
    Array.isArray(order.timeline) && order.timeline.length > 0
      ? order.timeline
      : buildFallbackTimeline({
          ...order,
          stage,
          status,
          assignedRiderId,
          paymentMethod,
          paymentStatus,
        });

  return {
    ...order,
    stage,
    status,
    assignedRiderId,
    paymentMethod,
    paymentStatus,
    deliveryNote: order.deliveryNote || '',
    contactPhone: order.contactPhone || getDeterministicPhone(order.id),
    lineItems,
    timeline,
  };
};

export const getPendingCountdownSecs = (
  createdAt,
  nowMs = Date.now(),
  windowSecs = PENDING_ACCEPT_WINDOW_SECS
) => {
  const startMs = new Date(createdAt).getTime();
  if (!Number.isFinite(startMs)) return windowSecs;
  const elapsedSecs = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const rem = windowSecs - (elapsedSecs % windowSecs);
  return rem === 0 ? windowSecs : rem;
};

export const runOptimisticAction = ({ snapshot, apply, validate, rollback, onError }) => {
  const validation = validate();
  if (!validation.allowed) {
    if (onError) onError(validation.reason || 'Action could not be completed.');
    return { ok: false, reason: validation.reason };
  }

  try {
    apply();
    return { ok: true };
  } catch (err) {
    rollback(snapshot);
    const reason = err?.message || 'State update rolled back.';
    if (onError) onError(reason);
    return { ok: false, reason };
  }
};
