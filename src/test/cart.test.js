import { describe, expect, it } from 'vitest';
import { calculateCartTotals, filterRestaurants } from '@/utils/cart';
import { RESTAURANTS } from '@/data/restaurants';

describe('calculateCartTotals', () => {
  it('computes subtotal, delivery fee, GST, tip, and partner base fare', () => {
    const items = [
      { id: '1', price: 200, quantity: 2 },
      { id: '2', price: 100, quantity: 1 },
    ];
    const totals = calculateCartTotals(items, 'SAVE100', 25);
    expect(totals.itemCount).toBe(3);
    expect(totals.subtotal).toBe(500);
    expect(totals.discount).toBe(100);
    expect(totals.deliveryFee).toBe(0); // free delivery >= ₹499
    expect(totals.taxes).toBe(20); // 5% of (500 - 100)
    expect(totals.tip).toBe(25);
    expect(totals.grandTotal).toBe(445);
    expect(totals.partnerBaseFare).toBeGreaterThanOrEqual(40);
  });

  it('caps percentage coupon discounts cleanly and ignores below-minimum codes', () => {
    const smallItems = [{ id: '1', price: 150, quantity: 1 }];
    expect(calculateCartTotals(smallItems, 'SAVE100', 0).discount).toBe(0);

    const bigItems = [{ id: '1', price: 600, quantity: 1 }];
    expect(calculateCartTotals(bigItems, 'WELCOME30', 0).discount).toBe(150);
    expect(calculateCartTotals(bigItems, 'FLAT50', 0).discount).toBe(120);
  });
});

describe('filterRestaurants', () => {
  it('filters by Pure Veg, search query, dish tag, and keeps closed spots last', () => {
    const vegOnly = filterRestaurants(RESTAURANTS, {
      storeTab: 'Delivery',
      pureVeg: true,
    });
    expect(vegOnly.length).toBeGreaterThan(0);
    expect(vegOnly.every((rest) => rest.isPureVeg)).toBe(true);
    expect(vegOnly[vegOnly.length - 1].isOpen).toBe(false);

    const searchHits = filterRestaurants(RESTAURANTS, {
      storeTab: 'Delivery',
      searchQuery: 'biryani',
    });
    expect(searchHits.some((rest) => rest.id === 'rest-arsalan')).toBe(true);

    const nightlifeHits = filterRestaurants(RESTAURANTS, {
      storeTab: 'Nightlife',
    });
    expect(nightlifeHits.every((rest) => rest.categories.includes('Nightlife'))).toBe(true);
  });
});
