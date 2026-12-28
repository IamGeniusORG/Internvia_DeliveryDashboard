import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createFleetDb, savePartnerProfile, saveVerifiedReview } from '@/db/fleetDb';
import { findDishAlternatives } from '@/domain/priceCompare';
import { rankRestaurantsByNearest } from '@/utils/geo';

const SAMPLE_RESTAURANTS = [
  {
    id: 'r-far-cheap',
    name: 'Cheap Biryani House',
    address: 'Howrah',
    lat: 22.5839,
    lng: 88.3426,
    rating: 4.3,
    isOpen: true,
    baseEtaMins: 32,
    distanceKm: 7.2,
    menu: [{ id: 'd1', name: 'Chicken Dum Biryani', price: 220, isVeg: false }],
  },
  {
    id: 'r-near-pricy',
    name: 'Salt Lake Royal Biryani',
    address: 'Sector V, Salt Lake',
    lat: 22.5726,
    lng: 88.4339,
    rating: 4.6,
    isOpen: true,
    baseEtaMins: 20,
    distanceKm: 0.8,
    menu: [{ id: 'd2', name: 'Kolkata Chicken Biryani', price: 320, isVeg: false }],
  },
];

describe('Multi-restaurant GPS & price comparator', () => {
  it('ranks nearest restaurants accurately from user GPS coordinates', () => {
    const ranked = rankRestaurantsByNearest(SAMPLE_RESTAURANTS, [22.5726, 88.4339]);
    expect(ranked[0].id).toBe('r-near-pricy');
    expect(ranked[0].liveDistanceKm).toBeLessThan(ranked[1].liveDistanceKm);
  });

  it('finds same-dish alternatives and tags Cheapest & Closest accurately', () => {
    const { family, matches } = findDishAlternatives(
      'Kolkata Chicken Biryani',
      SAMPLE_RESTAURANTS,
      [22.5726, 88.4339]
    );
    expect(family).toBe('biryani');
    expect(matches).toHaveLength(2);
    expect(matches[0].restaurantId).toBe('r-far-cheap');
    expect(matches[0].isCheapest).toBe(true);
    expect(matches.find((m) => m.restaurantId === 'r-near-pricy')?.isClosest).toBe(true);
  });
});

describe('Dexie v2 verified reviews & partner registration', () => {
  it('persists verified reviews and partner profiles cleanly in IndexedDB v2', async () => {
    const testDb = createFleetDb(`TestFleetV2_${Date.now()}`);
    await testDb.open();

    const savedReview = await saveVerifiedReview(
      {
        orderId: 'ORD-9001',
        restaurantId: 'rest-arsalan',
        restaurantName: 'Arsalan Royal Kitchen',
        customerName: 'Aarav Sen',
        foodRating: 5,
        deliveryRating: 4,
        comment: 'Hot biryani and quick delivery!',
      },
      testDb
    );
    expect(savedReview.verified).toBe(true);

    const savedPartner = await savePartnerProfile(
      {
        id: 'chef-test-1',
        role: 'chef',
        name: 'Chef Vikram',
        email: 'vikram@kitchen.in',
        restaurantName: 'Vikram Spice Kitchen',
        cuisine: 'North Indian',
        address: 'Salt Lake Sec V',
      },
      testDb
    );
    expect(savedPartner.role).toBe('chef');

    const reviews = await testDb.reviews.toArray();
    const partners = await testDb.partners.toArray();
    expect(reviews).toHaveLength(1);
    expect(reviews[0].foodRating).toBe(5);
    expect(partners).toHaveLength(1);
    expect(partners[0].restaurantName).toBe('Vikram Spice Kitchen');

    await testDb.delete();
  });
});
