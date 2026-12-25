import { describe, expect, it } from 'vitest';
import {
  calculateHaversineKm,
  findNearestZone,
  formatCoordsPair,
  formatReverseGeocode,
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

  it('finds nearest Kolkata zone and formats coordinates & reverse geocode labels', () => {
    const nearest = findNearestZone(22.5538, 88.353);
    expect(nearest.zoneId).toBe('kolkata-parkstreet');
    expect(nearest.distanceKm).toBeLessThan(0.5);

    expect(formatCoordsPair(22.5726, 88.4339)).toBe('22.57260° N, 88.43390° E');

    const geoLabel = formatReverseGeocode(
      {
        display_name: 'Sector V, Salt Lake, Bidhannagar, West Bengal, 700091',
        address: {
          suburb: 'Sector V',
          city: 'Bidhannagar',
          state: 'West Bengal',
          postcode: '700091',
        },
      },
      22.5726,
      88.4339
    );
    expect(geoLabel.label).toBe('Sector V, Bidhannagar');
    expect(geoLabel.postcode).toBe('700091');

    const fallback = formatReverseGeocode(null, 22.5726, 88.4339);
    expect(fallback.label).toBe('22.57260° N, 88.43390° E');
  });
});
