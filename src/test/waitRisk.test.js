import { describe, expect, it } from 'vitest';
import { aggregateSlowestKitchens, computeWaitRisk } from '@/domain/waitRisk';

describe('computeWaitRisk', () => {
  it('classifies low, busy, and jammed kitchens cleanly', () => {
    expect(computeWaitRisk(0, 12, null).level).toBe('low');
    expect(computeWaitRisk(2, 14, null).level).toBe('busy');
    expect(computeWaitRisk(5, 20, null).level).toBe('jammed');
  });

  it('escalates wait risk when stockRisk is high', () => {
    const res = computeWaitRisk(0, 12, { level: 'high', reason: 'Out of Burger Bun' });
    expect(res.level).toBe('jammed');
    expect(res.reason).toBe('Out of Burger Bun');
  });
});

describe('aggregateSlowestKitchens', () => {
  it('aggregates wait logs, computes avg/max/pickups, sorts descending, and assigns severity', () => {
    const ranked = aggregateSlowestKitchens([
      { restaurantId: 'r-fast', restaurantName: 'Quick Bites', waitMinutes: 3 },
      { restaurantId: 'r-slow', restaurantName: 'Slow Tandoor', waitMinutes: 14 },
      { restaurantId: 'r-slow', restaurantName: 'Slow Tandoor', waitMinutes: 10 },
      { restaurantId: 'r-mid', restaurantName: 'Mid Kitchen', waitMinutes: 8 },
      { restaurantId: 'r-mid', restaurantName: 'Mid Kitchen', waitMinutes: 6 },
      { restaurantId: 'r-tie', restaurantName: 'Tie Kitchen', waitMinutes: 7 },
    ]);

    expect(ranked.map((r) => r.restaurantId)).toEqual(['r-slow', 'r-mid', 'r-tie', 'r-fast']);
    expect(ranked[0]).toEqual({
      restaurantId: 'r-slow',
      restaurantName: 'Slow Tandoor',
      avgWaitMins: 12,
      maxWaitMins: 14,
      pickups: 2,
      severity: 'high',
    });
    expect(ranked[1]).toEqual({
      restaurantId: 'r-mid',
      restaurantName: 'Mid Kitchen',
      avgWaitMins: 7,
      maxWaitMins: 8,
      pickups: 2,
      severity: 'medium',
    });
    expect(ranked[2].maxWaitMins).toBe(7);
    expect(ranked[3].severity).toBe('low');
  });

  it('skips entries missing both restaurantId and restaurantName', () => {
    expect(aggregateSlowestKitchens([{ waitMinutes: 15 }, {}])).toEqual([]);
  });
});
