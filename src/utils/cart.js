import { PROMO_COUPONS } from '@/utils/constants';

export const calculateCartTotals = (items, couponCode = '', tip = 0, autoDiscount = 0) => {
  const safeItems = Array.isArray(items) ? items : [];
  const itemCount = safeItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = safeItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  let discount = 0;
  let appliedCoupon = null;
  const normalizedCode = String(couponCode || '').trim().toUpperCase();
  const coupon = PROMO_COUPONS[normalizedCode];

  if (coupon && subtotal >= coupon.minSubtotal) {
    if (coupon.type === 'flat') {
      discount = Math.min(subtotal, coupon.value);
    } else if (coupon.type === 'percent') {
      discount = Math.min(
        coupon.maxDiscount ?? subtotal,
        Math.round((subtotal * coupon.value) / 100)
      );
    }
    appliedCoupon = coupon;
  }

  // Apply usage / calendar / birthday auto-discount when no higher manual coupon overrides it
  const safeAuto = Math.max(0, Number(autoDiscount) || 0);
  const appliedAutoDiscount = !appliedCoupon && safeAuto > 0 ? Math.min(subtotal, safeAuto) : 0;
  if (appliedAutoDiscount > 0) {
    discount = appliedAutoDiscount;
  }

  const deliveryFee = subtotal === 0 ? 0 : subtotal >= 499 ? 0 : 35;
  const taxes = subtotal === 0 ? 0 : Math.round((subtotal - discount) * 0.05);
  const safeTip = subtotal === 0 ? 0 : Math.max(0, Number(tip) || 0);
  const grandTotal = Math.max(0, subtotal - discount + deliveryFee + taxes + safeTip);

  // Driver payout formula tied directly to order distance & tip
  const partnerBaseFare = subtotal === 0 ? 0 : Math.max(40, Math.round(35 + deliveryFee * 0.6 + itemCount * 5));

  return {
    itemCount,
    subtotal,
    discount,
    appliedCoupon,
    appliedAutoDiscount,
    deliveryFee,
    taxes,
    tip: safeTip,
    grandTotal,
    partnerBaseFare,
  };
};

export const filterRestaurants = (restaurants, criteria) => {
  const {
    searchQuery = '',
    storeTab = 'Delivery',
    pureVeg = false,
    cuisine = 'All',
    dishFilter = '',
    minRating = 0,
    offersOnly = false,
    sortBy = 'recommended',
    zoneEtaOffset = 0,
  } = criteria;

  const query = searchQuery.trim().toLowerCase();
  const dish = dishFilter.trim().toLowerCase();

  let list = restaurants.filter((restaurant) => {
    if (!restaurant.categories.includes(storeTab)) return false;
    if (pureVeg && !restaurant.isPureVeg) return false;
    if (cuisine !== 'All' && !restaurant.cuisines.includes(cuisine)) return false;
    if (minRating > 0 && restaurant.rating < minRating) return false;
    if (offersOnly && !restaurant.offerTag) return false;

    if (dish) {
      const matchesDish =
        restaurant.dishTags.some((tag) => tag.toLowerCase().includes(dish)) ||
        restaurant.menu.some((item) => item.name.toLowerCase().includes(dish));
      if (!matchesDish) return false;
    }

    if (query) {
      const matchesName = restaurant.name.toLowerCase().includes(query);
      const matchesCuisine = restaurant.cuisines.some((item) =>
        item.toLowerCase().includes(query)
      );
      const matchesMenu = restaurant.menu.some((item) =>
        item.name.toLowerCase().includes(query)
      );
      if (!matchesName && !matchesCuisine && !matchesMenu) return false;
    }

    return true;
  });

  // Always keep currently closed restaurants at the bottom
  const sorted = [...list].sort((a, b) => {
    if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
    switch (sortBy) {
      case 'rating':
        return b.rating - a.rating;
      case 'deliveryTime':
        return a.baseEtaMins + zoneEtaOffset - (b.baseEtaMins + zoneEtaOffset);
      case 'costLow':
        return a.priceForOne - b.priceForOne;
      case 'costHigh':
        return b.priceForOne - a.priceForOne;
      case 'recommended':
      default:
        if (Boolean(a.isPromoted) !== Boolean(b.isPromoted)) {
          return a.isPromoted ? -1 : 1;
        }
        return b.rating - a.rating;
    }
  });

  return sorted;
};
