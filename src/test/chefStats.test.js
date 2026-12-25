import { describe, expect, it } from 'vitest';
import { computeKitchenStats } from '@/utils/chefStats';
import { RESTAURANTS } from '@/data/restaurants';
import { ORDER_STATUS } from '@/utils/constants';

describe('computeKitchenStats', () => {
  it('returns distinct per-kitchen metrics and sales curves when switching kitchens', () => {
    const arsalan = RESTAURANTS.find((r) => r.id === 'rest-arsalan');
    const smash = RESTAURANTS.find((r) => r.id === 'rest-burger');
    const orders = [
      {
        id: 'ORD-101',
        restaurantName: 'Arsalan Royal Kitchen',
        baseFare: 80,
        tip: 20,
        rating: 5.0,
        status: ORDER_STATUS.DELIVERED,
        deliveredAt: '2026-12-25T13:15:00',
        customerPaid: 420,
        itemsCount: 2,
      },
      {
        id: 'ORD-102',
        restaurantName: 'Smash & Stack Co.',
        baseFare: 60,
        tip: 10,
        rating: null,
        status: ORDER_STATUS.PENDING,
        deliveredAt: null,
        itemsCount: 1,
      },
    ];

    const statsA = computeKitchenStats(arsalan, orders);
    const statsB = computeKitchenStats(smash, orders);

    expect(statsA.totalRevenue).not.toBe(statsB.totalRevenue);
    expect(statsA.pendingCount).toBe(0);
    expect(statsB.pendingCount).toBe(1);
    expect(statsA.chartData).toHaveLength(7);
    expect(statsB.chartData).toHaveLength(7);
  });
});
