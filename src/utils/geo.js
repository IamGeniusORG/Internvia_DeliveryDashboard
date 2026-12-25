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
