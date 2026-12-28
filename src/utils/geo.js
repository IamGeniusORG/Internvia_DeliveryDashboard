/**
 * Real geographic coordinates across Kolkata (Salt Lake, New Town, Park Street,
 * Ballygunge, Chinar Park, Dum Dum, Howrah) so Leaflet plots authentic streets.
 */
const LOCATION_COORDS = [
  { pattern: /sector 5|sector v|webel|technopolis/i, coords: [22.5726, 88.4339], label: 'Sector V, Salt Lake' },
  { pattern: /city centre 1|ce block|fd block/i, coords: [22.5877, 88.4091], label: 'City Centre 1, Salt Lake' },
  { pattern: /karunamoyee|ed block|ec block|sector 2|ee block|bf block|cd block|tank/i, coords: [22.5847, 88.4239], label: 'Karunamoyee, Salt Lake' },
  { pattern: /uniworld|harmony/i, coords: [22.5707, 88.4816], label: 'Uniworld City, New Town' },
  { pattern: /axis mall|action area 1|new town|hatibagan crossing/i, coords: [22.5798, 88.4596], label: 'Action Area 1, New Town' },
  { pattern: /ecospace|infinity business|dlf/i, coords: [22.5809, 88.4848], label: 'Ecospace, New Town' },
  { pattern: /candor|shapoorji|sukhobrishti/i, coords: [22.5597, 88.4979], label: 'Candor TechSpace, New Town' },
  { pattern: /elita garden/i, coords: [22.5924, 88.4631], label: 'Elita Garden Vista' },
  { pattern: /chinar park|vip road|greenwood/i, coords: [22.6256, 88.4316], label: 'Chinar Park, VIP Road' },
  { pattern: /park street|park circus|park mansions|camac/i, coords: [22.5535, 88.3526], label: 'Park Street' },
  { pattern: /ballygunge|gariahat/i, coords: [22.5236, 88.3666], label: 'Ballygunge' },
  { pattern: /southern avenue/i, coords: [22.5122, 88.3563], label: 'Southern Avenue' },
  { pattern: /dum dum/i, coords: [22.642, 88.4215], label: 'Dum Dum' },
  { pattern: /howrah/i, coords: [22.5839, 88.3426], label: 'Howrah' },
];

const DEFAULT_PICKUP = [22.5726, 88.4339];
const DEFAULT_DROPOFF = [22.5815, 88.4622];

export const resolveKolkataCoords = (address = '', fallback = DEFAULT_PICKUP) => {
  const match = LOCATION_COORDS.find((entry) => entry.pattern.test(address));
  if (match) return match.coords;
  return fallback;
};

export const getOrderCoordinates = (order) => {
  const pickup = resolveKolkataCoords(order?.pickupAddress, DEFAULT_PICKUP);
  let dropoff = resolveKolkataCoords(order?.dropoffAddress, DEFAULT_DROPOFF);

  // Ensure pickup and dropoff are visually distinct if both resolve to the same zone
  if (
    Math.abs(pickup[0] - dropoff[0]) < 0.002 &&
    Math.abs(pickup[1] - dropoff[1]) < 0.002
  ) {
    dropoff = [pickup[0] + 0.011, pickup[1] + 0.018];
  }

  return { pickup, dropoff };
};

export const interpolateCoords = (start, end, t) => [
  start[0] + (end[0] - start[0]) * t,
  start[1] + (end[1] - start[1]) * t,
];

export const calculateHaversineKm = (a, b) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * sinLng * sinLng;
  return Number((R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))).toFixed(1));
};

export const ZONE_COORDS = Object.freeze({
  'kolkata-saltlake': [22.5726, 88.4339],
  'kolkata-newtown': [22.5798, 88.4596],
  'kolkata-parkstreet': [22.5535, 88.3526],
  'kolkata-ballygunge': [22.5236, 88.3666],
  'kolkata-dumdum': [22.642, 88.4215],
  'kolkata-howrah': [22.5839, 88.3426],
});

export const formatCoordsPair = (lat, lng) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
};

export const findNearestZone = (lat, lng) => {
  let best = { zoneId: 'kolkata-saltlake', distanceKm: Infinity };
  Object.entries(ZONE_COORDS).forEach(([zoneId, coords]) => {
    const distanceKm = calculateHaversineKm([lat, lng], coords);
    if (distanceKm < best.distanceKm) {
      best = { zoneId, distanceKm };
    }
  });
  return best;
};

export const formatReverseGeocode = (payload, lat, lng) => {
  const addr = payload?.address ?? {};
  const area =
    addr.neighbourhood ||
    addr.suburb ||
    addr.quarter ||
    addr.city_district ||
    addr.hamlet ||
    addr.village ||
    addr.road ||
    '';
  const city =
    addr.city || addr.town || addr.municipality || addr.state_district || addr.county || '';
  const state = addr.state || '';
  const postcode = addr.postcode || '';

  const parts = [area, city].filter(Boolean);
  const label =
    parts.length > 0
      ? [...new Set(parts)].join(', ')
      : state || formatCoordsPair(lat, lng);

  const fullAddress =
    payload?.display_name ||
    [addr.road, area, city, state, postcode].filter(Boolean).join(', ') ||
    formatCoordsPair(lat, lng);

  return {
    label,
    fullAddress,
    city: city || state,
    state,
    postcode,
  };
};

export const reverseGeocodeCoords = async (lat, lng, timeoutMs = 6500) => {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return formatReverseGeocode(data, lat, lng);
  } catch {
    return formatReverseGeocode(null, lat, lng);
  } finally {
    window.clearTimeout(timerId);
  }
};

/**
 * Resolves geographic [lat, lng] coordinates for a restaurant listing.
 */
export const getRestaurantCoords = (restaurant) => {
  if (!restaurant) return DEFAULT_PICKUP;
  if (Number.isFinite(restaurant.lat) && Number.isFinite(restaurant.lng)) {
    return [restaurant.lat, restaurant.lng];
  }
  const haystack = `${restaurant.address || ''} ${restaurant.name || ''}`;
  return resolveKolkataCoords(haystack, DEFAULT_PICKUP);
};

/**
 * Attaches real Haversine distance (km) from the user's GPS / zone point
 * and sorts restaurants nearest-first.
 */
export const rankRestaurantsByNearest = (restaurants = [], originCoords = null) => {
  if (!originCoords || !Array.isArray(originCoords) || originCoords.length !== 2) {
    return restaurants;
  }
  return [...restaurants]
    .map((rest) => {
      const coords = getRestaurantCoords(rest);
      const liveDistanceKm = calculateHaversineKm(originCoords, coords);
      return { ...rest, liveDistanceKm };
    })
    .sort((a, b) => {
      if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
      return a.liveDistanceKm - b.liveDistanceKm;
    });
};
