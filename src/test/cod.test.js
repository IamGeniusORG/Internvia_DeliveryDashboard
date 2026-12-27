import { describe, expect, it } from 'vitest';
import { calculateChange, checkCodLimit, COD_TENDER_CHIPS } from '@/domain/cod';

describe('cod domain helpers', () => {
  it('detects float cap breach and near-limit warnings accurately', () => {
    expect(COD_TENDER_CHIPS.length).toBeGreaterThanOrEqual(5);

    const breach = checkCodLimit(1420, 650, 2000);
    expect(breach.exceedsCap).toBe(true);
    expect(breach.projected).toBe(2070);
    expect(breach.warning).toContain('Exceeds');

    const near = checkCodLimit(1600, 0, 2000);
    expect(near.exceedsCap).toBe(false);
    expect(near.nearCap).toBe(true);

    const ok = checkCodLimit(500, 400, 2000);
    expect(ok.exceedsCap).toBe(false);
    expect(ok.nearCap).toBe(false);
    expect(ok.warning).toBeNull();
  });

  it('calculates exact return change and handles shortfalls safely', () => {
    expect(calculateChange(500, 420)).toMatchObject({ change: 80, isExact: false, isShort: false });
    expect(calculateChange(420, 420)).toMatchObject({ change: 0, isExact: true, isShort: false });
    expect(calculateChange(200, 420)).toMatchObject({ change: 0, shortfall: 220, isShort: true });
    expect(calculateChange(-100, 350)).toMatchObject({ tendered: 0, change: 0, shortfall: 350, isShort: true });
  });
});
