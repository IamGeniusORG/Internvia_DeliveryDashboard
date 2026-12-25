import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsUrl,
  formatStepDistance,
} from '@/utils/routing';

describe('routing helpers', () => {
  it('formats turn distances cleanly in meters and kilometers', () => {
    expect(formatStepDistance(84)).toBe('80 m');
    expect(formatStepDistance(1460)).toBe('1.5 km');
  });

  it('builds a valid Google Maps driving directions deep link', () => {
    const url = buildGoogleMapsUrl([22.5726, 88.4339], [22.5707, 88.4816]);
    expect(url).toContain('google.com/maps/dir/');
    expect(url).toContain('origin=22.5726%2C88.4339');
    expect(url).toContain('destination=22.5707%2C88.4816');
    expect(url).toContain('travelmode=driving');
  });
});
