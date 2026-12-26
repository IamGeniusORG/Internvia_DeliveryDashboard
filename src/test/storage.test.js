import { describe, expect, it } from 'vitest';
import { isValidDashboardPayload, loadDashboardState } from '@/utils/storage';
import { ORDER_STATUS, STORAGE_KEY } from '@/utils/constants';
import { createSeedState } from '@/data/mockData';

describe('storage payload validation', () => {
  it('accepts valid versioned seed payload', () => {
    expect(isValidDashboardPayload(createSeedState())).toBe(true);
  });

  it('rejects null, wrong schema version, or corrupted order statuses', () => {
    expect(isValidDashboardPayload(null)).toBe(false);
    expect(isValidDashboardPayload({ ...createSeedState(), version: 99 })).toBe(
      false
    );
    expect(
      isValidDashboardPayload({
        ...createSeedState(),
        orders: [{ id: 'X', restaurantName: 'Test', baseFare: 10, status: 'Bad' }],
      })
    ).toBe(false);
  });

  it('normalizes legacy v1 persisted orders with payment, phone, and timeline defaults', () => {
    const legacy = {
      ...createSeedState(),
      shiftStartedAt: undefined,
      orders: [
        {
          id: 'ORD-5001',
          restaurantName: 'Legacy Kitchen',
          customerName: 'Riya',
          baseFare: 55,
          tip: 15,
          status: ORDER_STATUS.PENDING,
          createdAt: '2026-12-26T09:00:00.000Z',
        },
      ],
    };

    const prevWindow = globalThis.window;
    const store = new Map([[STORAGE_KEY, JSON.stringify(legacy)]]);
    globalThis.window = {
      localStorage: {
        getItem: (key) => store.get(key) ?? null,
      },
    };

    try {
      const hydrated = loadDashboardState(createSeedState());
      const order = hydrated.orders[0];
      expect(order.paymentMethod).toBe('upi');
      expect(order.paymentStatus).toBe('paid');
      expect(order.contactPhone).toContain('+91');
      expect(Array.isArray(order.timeline)).toBe(true);
      expect(order.timeline.length).toBeGreaterThanOrEqual(1);
    } finally {
      globalThis.window = prevWindow;
    }
  });
});
