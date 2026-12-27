import { describe, expect, it } from 'vitest';
import { computeTrueProfit, DEFAULT_RIDER_SETTINGS } from '@/domain/profit';
import { getZoneDistanceKm } from '@/domain/zones';

describe('zones & getZoneDistanceKm', () => {
  it('returns symmetric distances and 0 for identical zones', () => {
    expect(getZoneDistanceKm('saltlake-sec5', 'saltlake-sec5')).toBe(0);
    expect(getZoneDistanceKm('saltlake-sec5', 'newtown-aa1')).toBe(
      getZoneDistanceKm('newtown-aa1', 'saltlake-sec5')
    );
    expect(getZoneDistanceKm('saltlake-sec5', 'park-street')).toBeGreaterThan(5);
  });
});

describe('computeTrueProfit', () => {
  it('computes net profit, fuel burn, wear cost, and hourly rate accurately', () => {
    const order = {
      id: 'ORD-T1',
      pickupAddress: 'Sector 5, Salt Lake',
      dropoffAddress: 'Action Area 1, New Town',
      distanceKm: 4.0,
      pickupKm: 1.0,
      grossPayout: 100,
      travelMinutes: 18,
      predictedWaitMinutes: 4,
    };

    const result = computeTrueProfit(order, {
      ...DEFAULT_RIDER_SETTINGS,
      mileageKmpl: 50,
      fuelPricePerLiter: 100,
      wearCostPerKm: 1,
      returnZoneBiasEnabled: false,
    });

    // totalKm = 1 + 4 = 5km -> fuelCost = (5/50)*100 = 10, wearCost = 5 -> netProfit = 85
    expect(result.totalKm).toBe(5);
    expect(result.fuelCost).toBe(10);
    expect(result.wearCost).toBe(5);
    expect(result.netProfit).toBe(85);
    expect(result.totalMinutes).toBe(22);
    expect(result.hourlyRate).toBe(Math.round((85 / 22) * 60));
    expect(result.verdict).toBe('accept');
  });

  it('penalizes dead-end drops and boosts heading-home trips when return bias is enabled', () => {
    const deadEndOrder = {
      pickupAddress: 'Sector 5, Salt Lake',
      dropoffAddress: 'Ballygunge, Kolkata',
      distanceKm: 6,
      pickupKm: 1,
      grossPayout: 90,
      travelMinutes: 25,
      predictedWaitMinutes: 8,
    };
    const homeOrder = {
      pickupAddress: 'Sector 5, Salt Lake',
      dropoffAddress: 'Action Area 1, New Town',
      distanceKm: 3,
      pickupKm: 1,
      grossPayout: 75,
      travelMinutes: 15,
      predictedWaitMinutes: 3,
    };

    const settings = {
      ...DEFAULT_RIDER_SETTINGS,
      returnZoneBiasEnabled: true,
      returnZoneId: 'newtown-aa1',
    };

    const deadRes = computeTrueProfit(deadEndOrder, settings);
    const homeRes = computeTrueProfit(homeOrder, settings);

    expect(deadRes.deadEndPenalty).toBe(true);
    expect(deadRes.verdict).toBe('skip');
    expect(deadRes.returnDeadKm).toBeGreaterThan(4.5);

    expect(homeRes.headingHome).toBe(true);
    expect(homeRes.returnDeadKm).toBe(0);
    expect(homeRes.verdict).toBe('accept');
  });

  it('guards against zero mileage and recommends skip on low net profit', () => {
    const res = computeTrueProfit(
      { distanceKm: 5, grossPayout: 32, travelMinutes: 25, predictedWaitMinutes: 10 },
      { mileageKmpl: 0, fuelPricePerLiter: 105, minNetProfit: 35 }
    );
    expect(Number.isFinite(res.fuelCost)).toBe(true);
    expect(res.verdict).toBe('skip');
  });

  it('guards against cleared/NaN string settings without producing NaN', () => {
    const res = computeTrueProfit(
      { distanceKm: 3.5, grossPayout: 85, travelMinutes: 15, predictedWaitMinutes: 2 },
      { mileageKmpl: '', fuelPricePerLiter: 'abc', wearCostPerKm: '', minNetProfit: NaN }
    );
    expect(Number.isFinite(res.fuelCost)).toBe(true);
    expect(Number.isFinite(res.wearCost)).toBe(true);
    expect(Number.isFinite(res.netProfit)).toBe(true);
    expect(Number.isFinite(res.hourlyRate)).toBe(true);
  });
});
