import { describe, expect, it } from 'vitest';
import {
  computeDynamicDiscountAmount,
  computeDynamicOffer,
  getSeasonalCalendarOffer,
  getUsageDiscountTier,
  isBirthdayOfferActive,
} from '@/domain/dynamicPricing';

describe('Dynamic usage-based, calendar seasonal & birthday pricing', () => {
  it('gives occasional/new users higher discounts than frequent regular users', () => {
    const occasional = getUsageDiscountTier(0);
    const active = getUsageDiscountTier(3);
    const regular = getUsageDiscountTier(8);

    expect(occasional.percent).toBe(25);
    expect(active.percent).toBe(15);
    expect(regular.percent).toBe(5);
    expect(occasional.percent).toBeGreaterThan(active.percent);
    expect(active.percent).toBeGreaterThan(regular.percent);
  });

  it('triggers the right seasonal offer automatically across Jan-Apr, May-Aug, and Sep-Dec', () => {
    expect(getSeasonalCalendarOffer('2027-01-03').code).toBe('NEWYEAR30');
    expect(getSeasonalCalendarOffer('2027-03-18').code).toBe('SPRING18');
    expect(getSeasonalCalendarOffer('2027-05-20').code).toBe('SUMMER25');
    expect(getSeasonalCalendarOffer('2027-07-18').code).toBe('MONSOON20');
    expect(getSeasonalCalendarOffer('2027-10-12').code).toBe('PUJA28');
    expect(getSeasonalCalendarOffer('2026-12-28').code).toBe('HOLIDAY30');
  });

  it('unlocks 40% OFF Birthday offer strictly on the exact registered birthday only', () => {
    expect(isBirthdayOfferActive('2002-12-28', '2026-12-28')).toBe(true);
    expect(isBirthdayOfferActive('2002-12-29', '2026-12-28')).toBe(false);
    expect(isBirthdayOfferActive('2002-12-27', '2026-12-28')).toBe(false);
    expect(isBirthdayOfferActive('2002-06-15', '2026-12-28')).toBe(false);

    const regularOnBirthday = computeDynamicOffer({
      orderCount: 12,
      birthday: '2002-12-28',
      date: '2026-12-28',
    });
    expect(regularOnBirthday.birthdayActive).toBe(true);
    expect(regularOnBirthday.bestOffer.code).toBe('BDAY40');
    expect(regularOnBirthday.bestOffer.percent).toBe(40);
  });

  it('caps computed discount cleanly and avoids NaN on empty cart', () => {
    const offer = computeDynamicOffer({
      orderCount: 0,
      date: '2026-12-28',
    }).bestOffer;
    expect(computeDynamicDiscountAmount(0, offer)).toBe(0);
    expect(computeDynamicDiscountAmount(400, offer)).toBe(120); // 30% of 400
    expect(computeDynamicDiscountAmount(2000, offer)).toBe(250); // capped at 250
  });
});
