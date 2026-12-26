import { describe, expect, it, vi } from 'vitest';
import {
  canAdvanceOrder,
  canSkipOrder,
  getPendingCountdownSecs,
  normalizeOrderRecord,
  PAYMENT_STATUS,
  runOptimisticAction,
} from '@/shared/orderWorkflow';
import { ORDER_STATUS } from '@/utils/constants';
import {
  ACTION_TYPES,
  createInitialState,
  dashboardReducer,
} from '@/context/dashboardReducer';
import { createSeedState } from '@/data/mockData';
import { calculateEarningsSummary, calculatePartnerMetrics } from '@/utils/calculations';

describe('orderWorkflow state machine & guards', () => {
  it('blocks accepting pending orders while offline and allows active trips', () => {
    const pending = { id: 'ORD-1', status: ORDER_STATUS.PENDING };
    const accepted = { id: 'ORD-2', status: ORDER_STATUS.ACCEPTED };
    const delivered = { id: 'ORD-3', status: ORDER_STATUS.DELIVERED };

    expect(canAdvanceOrder(pending, false).allowed).toBe(false);
    expect(canAdvanceOrder(pending, true).allowed).toBe(true);
    expect(canAdvanceOrder(accepted, false).allowed).toBe(true);
    expect(canAdvanceOrder(delivered, true).allowed).toBe(false);
  });

  it('allows skipping only pending orders', () => {
    expect(canSkipOrder({ id: 'ORD-1', status: ORDER_STATUS.PENDING }).allowed).toBe(true);
    expect(canSkipOrder({ id: 'ORD-2', status: ORDER_STATUS.ACCEPTED }).allowed).toBe(false);
    expect(canSkipOrder({ id: 'ORD-3', status: ORDER_STATUS.DELIVERED }).allowed).toBe(false);
  });

  it('backfills legacy orders with payment fields, contactPhone, and timeline', () => {
    const legacy = {
      id: 'ORD-7001',
      restaurantName: 'Spice House',
      customerName: 'Dev',
      status: ORDER_STATUS.PENDING,
      baseFare: 50,
      tip: 10,
      createdAt: '2026-12-26T10:00:00.000Z',
    };
    const normalized = normalizeOrderRecord(legacy);
    expect(normalized.paymentMethod).toBe('upi');
    expect(normalized.paymentStatus).toBe(PAYMENT_STATUS.PAID);
    expect(normalized.contactPhone).toContain('+91');
    expect(normalized.timeline.length).toBeGreaterThanOrEqual(1);
  });

  it('flips COD paymentStatus to paid and appends audit timeline on Delivered', () => {
    const seed = createSeedState();
    const state = createInitialState(seed);
    // ORD-8489 is seeded as Picked Up + cod + pending
    const before = state.orders.find((o) => o.id === 'ORD-8489');
    expect(before.paymentMethod).toBe('cod');
    expect(before.paymentStatus).toBe('pending');
    const prevTimelineLen = before.timeline.length;

    const after = dashboardReducer(state, {
      type: ACTION_TYPES.ADVANCE_ORDER_STATUS,
      payload: { orderId: 'ORD-8489', nowIso: '2026-12-26T13:00:00.000Z' },
    });
    const delivered = after.orders.find((o) => o.id === 'ORD-8489');
    expect(delivered.status).toBe(ORDER_STATUS.DELIVERED);
    expect(delivered.paymentStatus).toBe('paid');
    expect(delivered.timeline).toHaveLength(prevTimelineLen + 1);
    expect(delivered.timeline[delivered.timeline.length - 1].action).toContain('paid');
  });

  it('computes dynamic cash vs digital payout breakdown, delta vs yesterday, and feedback summary', () => {
    const seed = createSeedState();
    const summary = calculateEarningsSummary(seed.orders, seed.weeklyEarnings);
    expect(summary.cashCollected + summary.digitalCollected).toBe(
      summary.baseFare + summary.tips
    );
    expect(summary.cashOrdersCount).toBe(2);
    expect(summary.digitalOrdersCount).toBe(4);
    expect(typeof summary.deltaVsYesterdayPct).toBe('number');

    const metrics = calculatePartnerMetrics(seed.orders, seed.rejectedCount, seed.dailyTargetOrders);
    expect(metrics.feedbackSummary.length).toBeGreaterThanOrEqual(3);
  });

  it('rolls back optimistic snapshot when apply throws', () => {
    const rollback = vi.fn();
    const onError = vi.fn();
    const result = runOptimisticAction({
      snapshot: ['old'],
      validate: () => ({ allowed: true }),
      apply: () => {
        throw new Error('simulated failure');
      },
      rollback,
      onError,
    });
    expect(result.ok).toBe(false);
    expect(rollback).toHaveBeenCalledWith(['old']);
    expect(onError).toHaveBeenCalledWith('simulated failure');
  });

  it('computes bounded live pending countdown seconds', () => {
    const created = '2026-12-26T12:00:00.000Z';
    const now = new Date('2026-12-26T12:00:25.000Z').getTime();
    expect(getPendingCountdownSecs(created, now, 90)).toBe(65);
  });

  it('enforces full Ember multi-role workflow guards, least-busy rider sort, contact lock, tip payout & idempotency', async () => {
    const wf = await import('@/shared/orderWorkflow');
    const seed = createSeedState();
    let state = createInitialState(seed);

    // Seed has placed -> confirmed -> packed -> assigned -> picked_up
    const placed = state.orders.find((o) => o.id === 'ORD-8492');
    expect(wf.classifyQueueGroup(placed, 'call_center', 'rider-tanmay')).toBe('needs_you');
    expect(wf.classifyQueueGroup(placed, 'delivery', 'rider-tanmay')).toBe('waiting');
    expect(wf.canExecuteMove(placed, wf.ORDER_STAGES.PACKED, 'packer', 'rider-tanmay').allowed).toBe(false);

    // Call Center edits address before packing & confirms
    state = dashboardReducer(state, {
      type: ACTION_TYPES.UPDATE_ORDER_CONTACT,
      payload: {
        orderId: 'ORD-8492',
        dropoffAddress: 'Flat 9A, Tower 3, New Town',
        contactPhone: '+91 99999 12345',
        deliveryNote: 'Ring bell twice',
        role: 'call_center',
      },
    });
    expect(state.orders.find((o) => o.id === 'ORD-8492').dropoffAddress).toContain('Flat 9A');

    state = dashboardReducer(state, {
      type: ACTION_TYPES.EXECUTE_WORKFLOW_MOVE,
      payload: { orderId: 'ORD-8492', targetStage: wf.ORDER_STAGES.CONFIRMED, role: 'call_center' },
    });
    // Packer marks packed
    state = dashboardReducer(state, {
      type: ACTION_TYPES.EXECUTE_WORKFLOW_MOVE,
      payload: { orderId: 'ORD-8492', targetStage: wf.ORDER_STAGES.PACKED, role: 'packer' },
    });
    // Contact edit MUST be refused once packed
    const afterBlockedEdit = dashboardReducer(state, {
      type: ACTION_TYPES.UPDATE_ORDER_CONTACT,
      payload: { orderId: 'ORD-8492', dropoffAddress: 'Hack', role: 'call_center' },
    });
    expect(afterBlockedEdit.orders.find((o) => o.id === 'ORD-8492').dropoffAddress).toContain('Flat 9A');

    // Least-busy-first rider picker sorts active riders ascending
    const riders = wf.getRiderLoadList(state.orders);
    expect(riders[0].activeCount).toBeLessThanOrEqual(riders[riders.length - 1].activeCount);

    // Dispatch assigns least-busy rider (Marco/Kabir/Riya have 0 while Tanmay has 2)
    const leastBusy = riders[0];
    expect(leastBusy.activeCount).toBe(0);
    state = dashboardReducer(state, {
      type: ACTION_TYPES.EXECUTE_WORKFLOW_MOVE,
      payload: {
        orderId: 'ORD-8492',
        targetStage: wf.ORDER_STAGES.ASSIGNED,
        role: 'warehouse',
        riderId: leastBusy.id,
      },
    });

    // Wrong rider CANNOT pick up someone else's order
    expect(
      wf.canExecuteMove(
        state.orders.find((o) => o.id === 'ORD-8492'),
        wf.ORDER_STAGES.PICKED_UP,
        'delivery',
        'rider-tanmay'
      ).allowed
    ).toBe(false);

    // Assigned rider picks up -> delivers -> COD marked paid + tip bumps earnings
    state = dashboardReducer(state, {
      type: ACTION_TYPES.EXECUTE_WORKFLOW_MOVE,
      payload: {
        orderId: 'ORD-8492',
        targetStage: wf.ORDER_STAGES.PICKED_UP,
        role: 'delivery',
        actorId: leastBusy.id,
      },
    });
    state = dashboardReducer(state, {
      type: ACTION_TYPES.EXECUTE_WORKFLOW_MOVE,
      payload: {
        orderId: 'ORD-8492',
        targetStage: wf.ORDER_STAGES.DELIVERED,
        role: 'delivery',
        actorId: leastBusy.id,
      },
    });
    const finished = state.orders.find((o) => o.id === 'ORD-8492');
    expect(finished.status).toBe(ORDER_STATUS.DELIVERED);
    expect(finished.paymentStatus).toBe('paid');

    const beforeTip = calculateEarningsSummary(state.orders, state.weeklyEarnings).tips;
    state = dashboardReducer(state, {
      type: ACTION_TYPES.ADD_ORDER_TIP,
      payload: { orderId: 'ORD-8492', tipAmount: 40 },
    });
    const afterTip = calculateEarningsSummary(state.orders, state.weeklyEarnings).tips;
    expect(afterTip).toBe(beforeTip + 40);

    // Idempotency key prevents duplicate orders
    const dupe = {
      ...finished,
      id: 'ORD-DUPE-1',
      idempotencyKey: 'idem-abc',
      stage: wf.ORDER_STAGES.PLACED,
      status: ORDER_STATUS.PENDING,
    };
    const once = dashboardReducer(state, { type: ACTION_TYPES.PLACE_ORDER, payload: dupe });
    const twice = dashboardReducer(once, { type: ACTION_TYPES.PLACE_ORDER, payload: { ...dupe, id: 'ORD-DUPE-2' } });
    expect(twice.orders.filter((o) => o.idempotencyKey === 'idem-abc')).toHaveLength(1);
  });
});
