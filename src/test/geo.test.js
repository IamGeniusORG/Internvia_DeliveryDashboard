import { describe, expect, it } from 'vitest';
import {
  calculateHaversineKm,
  getOrderCoordinates,
  interpolateCoords,
} from '@/utils/geo';

describe('geo helpers', () => {
  it('resolves distinct real Kolkata pickup & dropoff coordinates', () => {
    const { pickup, dropoff } = getOrderCoordinates({
      pickupAddress: 'Sector 5, Salt Lake, Kolkata',
      dropoffAddress: 'Uniworld City, Harmony Tower 2',
    });
    expect(pickup[0]).toBeGreaterThan(22);
    expect(pickup[1]).toBeGreaterThan(88);
    expect(calculateHaversineKm(pickup, dropoff)).toBeGreaterThan(1);
  });

  it('interpolates rider position smoothly along route', () => {
    const mid = interpolateCoords([22.5, 88.4], [22.6, 88.5], 0.5);
    expect(mid[0]).toBeCloseTo(22.55, 5);
    expect(mid[1]).toBeCloseTo(88.45, 5);
  });
});
