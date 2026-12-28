/**
 * Pure Dynamic Usage, Seasonal Calendar & Birthday Discount Engine.
 * Zero React, zero side effects — fully deterministic & unit-testable.
 *
 * Rules:
 *  - Usage-based pricing: occasional/new diners get higher discounts than regular diners
 *  - Calendar seasonal offers (automatic from real date):
 *      * Jan 1 – Jan 10: New Year Special (30% OFF)
 *      * Jan 11 – Apr 30: Spring & Festive Season (18% OFF)
 *      * May 1 – Jun 30: Summer Holidays Offer (25% OFF)
 *      * Jul 1 – Aug 31: Monsoon Cravings (20% OFF)
 *      * Sep 1 – Nov 30: Pujas & Festive Season (28% OFF)
 *      * Dec 1 – Dec 17: Winter Feast (22% OFF)
 *      * Dec 18 – Dec 31: Year-End & Holiday Season (30% OFF)
 *  - Birthday offer: 40% OFF automatically ONLY on the user's registered birthday
 */

export const SEASONAL_CALENDAR_RULES = Object.freeze([
  {
    id: 'new-year',
    season: 'Jan – Apr',
    title: 'New Year Special',
    code: 'NEWYEAR30',
    percent: 30,
    maxDiscount: 250,
    dateRange: 'Jan 1 – Jan 10',
    accent: 'amber',
    previewIso: '2027-01-03',
  },
  {
    id: 'spring-fest',
    season: 'Jan – Apr',
    title: 'Spring & Holi Feast',
    code: 'SPRING18',
    percent: 18,
    maxDiscount: 150,
    dateRange: 'Jan 11 – Apr 30',
    accent: 'emerald',
    previewIso: '2027-03-18',
  },
  {
    id: 'summer-holidays',
    season: 'May – Aug',
    title: 'Summer Holidays Offer',
    code: 'SUMMER25',
    percent: 25,
    maxDiscount: 200,
    dateRange: 'May 1 – Jun 30',
    accent: 'sky',
    previewIso: '2027-05-20',
  },
  {
    id: 'monsoon',
    season: 'May – Aug',
    title: 'Monsoon Cravings Deal',
    code: 'MONSOON20',
    percent: 20,
    maxDiscount: 160,
    dateRange: 'Jul 1 – Aug 31',
    accent: 'indigo',
    previewIso: '2027-07-18',
  },
  {
    id: 'pujas-festive',
    season: 'Sep – Dec',
    title: 'Pujas & Festive Celebration',
    code: 'PUJA28',
    percent: 28,
    maxDiscount: 240,
    dateRange: 'Sep 1 – Nov 30',
    accent: 'rose',
    previewIso: '2027-10-12',
  },
  {
    id: 'year-end-holiday',
    season: 'Sep – Dec',
    title: 'Christmas & Year-End Holiday',
    code: 'HOLIDAY30',
    percent: 30,
    maxDiscount: 250,
    dateRange: 'Dec 18 – Dec 31',
    accent: 'rose',
    previewIso: '2026-12-28',
  },
]);

export const getUsageDiscountTier = (orderCount = 0) => {
  const count = Math.max(0, Math.floor(Number(orderCount) || 0));
  if (count <= 1) {
    return {
      id: 'occasional',
      label: 'New / Occasional Diner',
      badge: 'Welcome / Win-Back',
      code: 'COMEBACK25',
      percent: 25,
      maxDiscount: 200,
      orderCount: count,
      reason: 'High dynamic discount to welcome you back since you order occasionally.',
    };
  }
  if (count <= 4) {
    return {
      id: 'active',
      label: 'Active Diner',
      badge: 'Smart Saver',
      code: 'ACTIVE15',
      percent: 15,
      maxDiscount: 140,
      orderCount: count,
      reason: 'Balanced usage discount based on your recent orders.',
    };
  }
  return {
    id: 'regular',
    label: 'Regular Member',
    badge: 'Frequent Diner',
    code: 'LOYAL5',
    percent: 5,
    maxDiscount: 75,
    orderCount: count,
    reason: 'Lower dynamic promo rate since you order frequently (seasonal/birthday offers still apply!).',
  };
};

export const getSeasonalCalendarOffer = (dateInput = new Date()) => {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const month = safeDate.getMonth() + 1; // 1..12
  const day = safeDate.getDate(); // 1..31

  if (month === 1 && day <= 10) {
    return SEASONAL_CALENDAR_RULES[0]; // New Year Special
  }
  if (month >= 1 && month <= 4) {
    return SEASONAL_CALENDAR_RULES[1]; // Spring & Holi Feast
  }
  if (month === 5 || month === 6) {
    return SEASONAL_CALENDAR_RULES[2]; // Summer Holidays Offer
  }
  if (month === 7 || month === 8) {
    return SEASONAL_CALENDAR_RULES[3]; // Monsoon Cravings Deal
  }
  if (month >= 9 && month <= 11) {
    return SEASONAL_CALENDAR_RULES[4]; // Pujas & Festive Celebration
  }
  if (month === 12 && day >= 18) {
    return SEASONAL_CALENDAR_RULES[5]; // Christmas & Year-End Holiday
  }
  return {
    id: 'winter-feast',
    season: 'Sep – Dec',
    title: 'Winter Feast Offer',
    code: 'WINTER22',
    percent: 22,
    maxDiscount: 180,
    dateRange: 'Dec 1 – Dec 17',
    accent: 'sky',
    previewIso: '2026-12-10',
  };
};

export const isBirthdayOfferActive = (birthdayIso, dateInput = new Date()) => {
  if (!birthdayIso || typeof birthdayIso !== 'string') return false;
  const parts = birthdayIso.split('-').map((p) => Number.parseInt(p, 10));
  if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) return false;
  const [, bMonth, bDay] = parts;
  if (bMonth < 1 || bMonth > 12 || bDay < 1 || bDay > 31) return false;

  const now = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(now.getTime())) return false;

  // Strictly match exact registered birthday (month & day only)
  return now.getMonth() + 1 === bMonth && now.getDate() === bDay;
};

export const computeDynamicOffer = ({
  orderCount = 0,
  birthday = '',
  date = new Date(),
} = {}) => {
  const usageTier = getUsageDiscountTier(orderCount);
  const seasonalOffer = getSeasonalCalendarOffer(date);
  const birthdayActive = isBirthdayOfferActive(birthday, date);

  const birthdayOffer = birthdayActive
    ? {
        id: 'birthday',
        source: 'birthday',
        title: 'Happy Birthday Treat',
        code: 'BDAY40',
        percent: 40,
        maxDiscount: 300,
        reason: 'Special birthday reward on your food order (excludes delivery, GST & tip)!',
      }
    : null;

  const seasonalCandidate = {
    id: seasonalOffer.id,
    source: 'seasonal',
    title: seasonalOffer.title,
    code: seasonalOffer.code,
    percent: seasonalOffer.percent,
    maxDiscount: seasonalOffer.maxDiscount,
    dateRange: seasonalOffer.dateRange,
    season: seasonalOffer.season,
    reason: `Automatic ${seasonalOffer.season} calendar offer (${seasonalOffer.dateRange}).`,
  };

  const usageCandidate = {
    id: usageTier.id,
    source: 'usage',
    title: usageTier.label,
    code: usageTier.code,
    percent: usageTier.percent,
    maxDiscount: usageTier.maxDiscount,
    reason: usageTier.reason,
  };

  // Pick whichever single auto-offer saves the customer the most
  const candidates = [usageCandidate, seasonalCandidate];
  if (birthdayOffer) candidates.push(birthdayOffer);
  const bestOffer = [...candidates].sort((a, b) => b.percent - a.percent)[0];

  return {
    usageTier,
    seasonalOffer,
    birthdayActive,
    birthdayOffer,
    bestOffer,
    summaryLabel: `${bestOffer.title} · ${bestOffer.percent}% OFF (${bestOffer.code})`,
  };
};

export const computeDynamicDiscountAmount = (subtotal = 0, offer = null) => {
  const safeSub = Math.max(0, Number(subtotal) || 0);
  if (safeSub <= 0 || !offer || !Number.isFinite(Number(offer.percent))) return 0;
  const raw = Math.round((safeSub * Number(offer.percent)) / 100);
  const cap = Number.isFinite(Number(offer.maxDiscount))
    ? Number(offer.maxDiscount)
    : safeSub;
  return Math.min(safeSub, cap, Math.max(0, raw));
};
