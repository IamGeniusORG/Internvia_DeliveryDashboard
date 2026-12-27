import { describe, expect, it } from 'vitest';
import { scoreDemandZones } from '@/domain/heatmap';

describe('scoreDemandZones', () => {
  it('normalizes heat scores 0..100 and boosts zones with live pending orders', () => {
    const pendingOrders = [
      { id: '1', pickupAddress: 'Candor TechSpace, Gate 1' },
      { id: '2', pickupAddress: 'Candor TechSpace, Gate 2' },
      { id: '3', pickupAddress: 'Candor TechSpace, Gate 3' },
    ];
    const scored = scoreDemandZones(
      pendingOrders,
      { 'candor-hub': 2, 'saltlake-sec5': 2 },
      { 'candor-hub': 1, 'saltlake-sec5': 4 },
      'candor-hub'
    );
    expect(scored.length).toBeGreaterThanOrEqual(6);
    expect(scored[0].id).toBe('candor-hub');
    expect(scored[0].heatScore).toBe(100);
    expect(scored.every((z) => z.heatScore >= 0 && z.heatScore <= 100)).toBe(true);
    expect(scored[0].ordersPerRider).toBeGreaterThan(scored[scored.length - 1].ordersPerRider);
  });
});
