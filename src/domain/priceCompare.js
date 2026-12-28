import { calculateHaversineKm, getRestaurantCoords } from '@/utils/geo';

const DISH_FAMILY_KEYWORDS = [
  'biryani',
  'ramen',
  'sushi',
  'tempura',
  'dosa',
  'dim sum',
  'pizza',
  'margherita',
  'pepperoni',
  'pasta',
  'penne',
  'burger',
  'paneer',
  'chicken',
  'kebab',
  'momos',
  'fried rice',
  'noodles',
  'thali',
  'roll',
  'kathi',
  'waffle',
  'pancake',
  'brownie',
  'cake',
  'salad',
  'enchilada',
  'taco',
  'soup',
];

export const detectDishFamily = (dishName = '') => {
  const lower = String(dishName || '').toLowerCase();
  const matched = DISH_FAMILY_KEYWORDS.find((kw) => lower.includes(kw));
  if (matched) return matched;
  const tokens = lower.split(/[^a-z0-9]+/).filter((t) => t.length >= 4);
  return tokens[tokens.length - 1] ?? lower.trim();
};

/**
 * Finds all restaurants across the catalog serving the same dish family,
 * ranks them by price + real GPS distance, and tags Cheapest & Closest options.
 */
export const findDishAlternatives = (
  targetDishName,
  restaurants = [],
  originCoords = null
) => {
  const family = detectDishFamily(targetDishName);
  if (!family) return { family: '', matches: [] };

  const matches = [];
  for (const rest of restaurants) {
    const restCoords = getRestaurantCoords(rest);
    const distanceKm =
      originCoords && Array.isArray(originCoords) && originCoords.length === 2
        ? calculateHaversineKm(originCoords, restCoords)
        : Number(rest.distanceKm || 2.5);

    const bestMatch = (rest.menu ?? [])
      .filter((item) => item.name.toLowerCase().includes(family))
      .sort((a, b) => a.price - b.price)[0];

    if (!bestMatch) continue;
    matches.push({
      restaurantId: rest.id,
      restaurantName: rest.name,
      restaurantRating: rest.rating,
      isOpen: rest.isOpen,
      address: rest.address,
      etaMins: rest.baseEtaMins,
      distanceKm,
      dishId: bestMatch.id,
      dishName: bestMatch.name,
      price: bestMatch.price,
      isVeg: bestMatch.isVeg,
      isUnavailable: Boolean(bestMatch.isUnavailable),
      isAuto86: Boolean(bestMatch.isAuto86),
      auto86Reason: bestMatch.auto86Reason ?? null,
    });
  }

  if (matches.length === 0) return { family, matches: [] };

  const available = matches.filter((m) => m.isOpen && !m.isUnavailable);
  const pool = available.length > 0 ? available : matches;
  const minPrice = Math.min(...pool.map((m) => m.price));
  const minDist = Math.min(...pool.map((m) => m.distanceKm));

  const enriched = matches
    .map((entry) => ({
      ...entry,
      isCheapest: entry.price === minPrice && (available.length === 0 || (entry.isOpen && !entry.isUnavailable)),
      isClosest: entry.distanceKm === minDist && (available.length === 0 || (entry.isOpen && !entry.isUnavailable)),
    }))
    .sort((a, b) => {
      if (a.isUnavailable !== b.isUnavailable) return a.isUnavailable ? 1 : -1;
      if (a.price !== b.price) return a.price - b.price;
      return a.distanceKm - b.distanceKm;
    });

  return { family, matches: enriched };
};
