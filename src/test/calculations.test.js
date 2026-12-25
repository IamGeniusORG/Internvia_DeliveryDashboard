import { describe, expect, it } from 'vitest';
import {
  buildDailyChartData,
  buildWeeklyChartData,
  calculateEarningsSummary,
  calculateIncentiveState,
  calculatePartnerMetrics,
  filterOrders,
  getOrderCounts,
} from '@/utils/calculations';
import { ORDER_FILTERS, ORDER_STATUS } from '@/utils/constants';

const sampleOrders = [
  {
    id: 'ORD-1',
    restaurantName: 'Spice Route',
    distanceKm: 3.0,
    estimatedMins: 20,
    actualMins: null,
    baseFare: 60,
    tip: 20,
    rating: null,
    status: ORDER_STATUS.PENDING,
    deliveredAt: null,
  },
  {
    id: 'ORD-2',
    restaurantName: 'Tandoor Hub',
    distanceKm: 2.5,
    estimatedMins: 18,
    actualMins: null,
    baseFare: 50,
    tip: 15,
    rating: null,
    status: ORDER_STATUS.ACCEPTED,
    deliveredAt: null,
  },
  {
    id: 'ORD-3',
    restaurantName: 'Kathi Roll Co.',
    distanceKm: 4.0,
    estimatedMins: 22,
    actualMins: 20,
    baseFare: 70,
    tip: 25,
    rating: 5.0,
    status: ORDER_STATUS.DELIVERED,
    deliveredAt: '2026-12-25T10:30:00',
  },
  {
    id: 'ORD-4',
    restaurantName: 'Biryani Palace',
    distanceKm: 3.5,
    estimatedMins: 20,
    actualMins: 24,
    baseFare: 65,
    tip: 10,
    rating: 4.6,
    status: ORDER_STATUS.DELIVERED,
    deliveredAt: '2026-12-25T12:15:00',
  },
];

describe('order filtering and counts', () => {
  it('filters orders accurately by tab key', () => {
    expect(filterOrders(sampleOrders, ORDER_FILTERS.ALL)).toHaveLength(4);
    expect(filterOrders(sampleOrders, ORDER_FILTERS.PENDING)).toHaveLength(1);
    expect(filterOrders(sampleOrders, ORDER_FILTERS.ACTIVE)).toHaveLength(1);
    expect(filterOrders(sampleOrders, ORDER_FILTERS.DELIVERED)).toHaveLength(2);
  });

  it('computes accurate badge counts', () => {
    expect(getOrderCounts(sampleOrders)).toEqual({
      All: 4,
      Pending: 1,
      Active: 1,
      Delivered: 2,
    });
  });
});

describe('incentive tiers', () => {
  it('matches canonical design.md tier thresholds', () => {
    expect(calculateIncentiveState(0).incentiveBonus).toBe(0);
    expect(calculateIncentiveState(3).incentiveBonus).toBe(0);
    expect(calculateIncentiveState(3).ordersToNextTier).toBe(1);

    expect(calculateIncentiveState(4).incentiveBonus).toBe(120);
    expect(calculateIncentiveState(6).incentiveBonus).toBe(120);

    expect(calculateIncentiveState(7).incentiveBonus).toBe(250);
    expect(calculateIncentiveState(9).incentiveBonus).toBe(250);

    expect(calculateIncentiveState(10).incentiveBonus).toBe(450);
    expect(calculateIncentiveState(10).nextTier).toBeNull();
    expect(calculateIncentiveState(12).tierProgressPct).toBe(100);
  });
});

describe('earnings summary', () => {
  it('derives base fare, tips, distance, and bonus strictly from delivered orders', () => {
    const summary = calculateEarningsSummary(sampleOrders);
    expect(summary.completedCount).toBe(2);
    expect(summary.baseFare).toBe(135);
    expect(summary.tips).toBe(35);
    expect(summary.incentiveBonus).toBe(0);
    expect(summary.totalPayout).toBe(170);
    expect(summary.totalDistanceKm).toBe(7.5);
    expect(summary.avgPayoutPerOrder).toBe(85);
  });

  it('includes unlocked incentive bonus in total payout', () => {
    const fourDelivered = Array.from({ length: 4 }, (_, index) => ({
      id: `ORD-D-${index}`,
      baseFare: 50,
      tip: 10,
      distanceKm: 2,
      status: ORDER_STATUS.DELIVERED,
    }));
    const summary = calculateEarningsSummary(fourDelivered);
    expect(summary.baseFare).toBe(200);
    expect(summary.tips).toBe(40);
    expect(summary.incentiveBonus).toBe(120);
    expect(summary.totalPayout).toBe(360);
  });
});

describe('partner metrics', () => {
  it('computes rating, on-time %, acceptance %, and avg duration accurately', () => {
    const metrics = calculatePartnerMetrics(sampleOrders, 1, 4);
    expect(metrics.customerRating).toBe(4.8);
    expect(metrics.onTimeRate).toBe(50);
    expect(metrics.avgDeliveryMins).toBe(22);
    // 3 accepted/delivered vs 1 rejected = 75%
    expect(metrics.acceptanceRate).toBe(75);
    expect(metrics.targetProgressPct).toBe(50);
    expect(metrics.badges.some((badge) => badge.id === 'top-rated')).toBe(true);
  });
});

describe('chart data builders', () => {
  it('buckets delivered orders into daily time slots', () => {
    const chart = buildDailyChartData(sampleOrders);
    const slot9to11 = chart.find((slot) => slot.label === '9–11 AM');
    const slot11to1 = chart.find((slot) => slot.label === '11–1 PM');
    expect(slot9to11?.payout).toBe(95);
    expect(slot9to11?.orders).toBe(1);
    expect(slot11to1?.payout).toBe(75);
    expect(slot11to1?.orders).toBe(1);
  });

  it('appends live Today bar to weekly earnings history', () => {
    const weekly = buildWeeklyChartData(
      [{ day: 'Mon', payout: 800, orders: 8 }],
      520,
      6
    );
    expect(weekly).toHaveLength(2);
    expect(weekly[1]).toEqual({
      label: 'Today',
      payout: 520,
      orders: 6,
      isToday: true,
    });
  });
});
