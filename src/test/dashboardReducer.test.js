import { describe, expect, it } from 'vitest';
import {
  ACTION_TYPES,
  createInitialState,
  dashboardReducer,
} from '@/context/dashboardReducer';
import { ORDER_STATUS } from '@/utils/constants';
import { createSeedState } from '@/data/mockData';

describe('dashboardReducer', () => {
  it('toggles shift online/offline status', () => {
    const state = createInitialState(createSeedState());
    const offlineState = dashboardReducer(state, {
      type: ACTION_TYPES.TOGGLE_ONLINE,
    });
    expect(offlineState.isOnline).toBe(false);

    const onlineAgain = dashboardReducer(offlineState, {
      type: ACTION_TYPES.TOGGLE_ONLINE,
    });
    expect(onlineAgain.isOnline).toBe(true);
  });

  it('progresses an order linearly from Pending to Delivered', () => {
    const state = createInitialState(createSeedState());
    const orderId = 'ORD-8492'; // Pending

    const accepted = dashboardReducer(state, {
      type: ACTION_TYPES.ADVANCE_ORDER_STATUS,
      payload: { orderId },
    });
    expect(accepted.orders.find((o) => o.id === orderId).status).toBe(
      ORDER_STATUS.ACCEPTED
    );

    const pickedUp = dashboardReducer(accepted, {
      type: ACTION_TYPES.ADVANCE_ORDER_STATUS,
      payload: { orderId },
    });
    expect(pickedUp.orders.find((o) => o.id === orderId).status).toBe(
      ORDER_STATUS.PICKED_UP
    );

    const fixedIso = '2026-12-25T19:30:00.000Z';
    const delivered = dashboardReducer(pickedUp, {
      type: ACTION_TYPES.ADVANCE_ORDER_STATUS,
      payload: { orderId, nowIso: fixedIso },
    });
    const finalOrder = delivered.orders.find((o) => o.id === orderId);
    expect(finalOrder.status).toBe(ORDER_STATUS.DELIVERED);
    expect(finalOrder.deliveredAt).toBe(fixedIso);
    expect(typeof finalOrder.actualMins).toBe('number');
    expect(typeof finalOrder.rating).toBe('number');
  });

  it('blocks accepting Pending orders while offline, yet allows completing active trips', () => {
    const state = {
      ...createInitialState(createSeedState()),
      isOnline: false,
    };

    const blockedAccept = dashboardReducer(state, {
      type: ACTION_TYPES.ADVANCE_ORDER_STATUS,
      payload: { orderId: 'ORD-8492' }, // Pending
    });
    expect(blockedAccept.orders.find((o) => o.id === 'ORD-8492').status).toBe(
      ORDER_STATUS.PENDING
    );

    const completedActive = dashboardReducer(state, {
      type: ACTION_TYPES.ADVANCE_ORDER_STATUS,
      payload: { orderId: 'ORD-8489' }, // Picked Up
    });
    expect(completedActive.orders.find((o) => o.id === 'ORD-8489').status).toBe(
      ORDER_STATUS.DELIVERED
    );
  });

  it('skips only Pending orders and increments rejectedCount', () => {
    const state = createInitialState(createSeedState());
    const initialRejected = state.rejectedCount;

    const afterSkip = dashboardReducer(state, {
      type: ACTION_TYPES.REJECT_ORDER,
      payload: { orderId: 'ORD-8492' }, // Pending
    });
    expect(afterSkip.orders.some((o) => o.id === 'ORD-8492')).toBe(false);
    expect(afterSkip.rejectedCount).toBe(initialRejected + 1);

    const afterInvalidSkip = dashboardReducer(afterSkip, {
      type: ACTION_TYPES.REJECT_ORDER,
      payload: { orderId: 'ORD-8489' }, // Picked Up
    });
    expect(afterInvalidSkip.orders.some((o) => o.id === 'ORD-8489')).toBe(true);
    expect(afterInvalidSkip.rejectedCount).toBe(initialRejected + 1);
  });

  it('resets state back to clean seed data', () => {
    const modified = {
      ...createInitialState(createSeedState()),
      isOnline: false,
      rejectedCount: 9,
    };
    const freshSeed = createSeedState();
    const reset = dashboardReducer(modified, {
      type: ACTION_TYPES.RESET_DEMO_DATA,
      payload: freshSeed,
    });
    expect(reset.isOnline).toBe(true);
    expect(reset.rejectedCount).toBe(freshSeed.rejectedCount);
    expect(reset.orders).toHaveLength(freshSeed.orders.length);
  });

  it('places a live customer order at the top and records customer rating', () => {
    const state = createInitialState(createSeedState());
    const liveOrder = {
      id: 'ORD-9999',
      restaurantName: 'Momo I Am',
      pickupAddress: 'City Centre 1',
      customerName: 'Aarav',
      dropoffAddress: 'Sector 5',
      distanceKm: 2.3,
      estimatedMins: 20,
      actualMins: null,
      itemsCount: 2,
      baseFare: 55,
      tip: 20,
      rating: null,
      status: ORDER_STATUS.PENDING,
      createdAt: '2026-12-25T14:00:00.000Z',
      deliveredAt: null,
      source: 'storefront',
    };

    const withOrder = dashboardReducer(state, {
      type: ACTION_TYPES.PLACE_ORDER,
      payload: liveOrder,
    });
    expect(withOrder.orders[0].id).toBe('ORD-9999');

    const rated = dashboardReducer(withOrder, {
      type: ACTION_TYPES.RATE_ORDER,
      payload: { orderId: 'ORD-9999', rating: 4.5 },
    });
    expect(rated.orders[0].rating).toBe(4.5);
  });
});
