import { calculateHaversineKm } from '@/utils/geo';

/**
 * Canonical Kolkata micro-zones used across True Profit return-zone bias,
 * pickup dead-miles, and the "Where to Park Next" Demand-to-Rider Heatmap.
 */
export const KOLKATA_ZONES = Object.freeze([
  {
    id: 'saltlake-sec5',
    label: 'Sector V',
    fullName: 'Salt Lake Sector V',
    coords: [22.5726, 88.4339],
    mapX: 36,
    mapY: 48,
    baselineDemand: 6,
    baselineRiders: 3,
    pattern: /sector 5|sector v|webel|technopolis|infinity/i,
  },
  {
    id: 'saltlake-cc1',
    label: 'City Centre 1',
    fullName: 'City Centre 1, Salt Lake',
    coords: [22.5877, 88.4091],
    mapX: 20,
    mapY: 32,
    baselineDemand: 4,
    baselineRiders: 3,
    pattern: /city centre 1|ce block|fd block|karunamoyee|ed block|ec block|sector 2|sector 1|sector 3|ee block|bf block|cd block|cj block|tank/i,
  },
  {
    id: 'newtown-aa1',
    label: 'New Town AA1',
    fullName: 'New Town Action Area 1',
    coords: [22.5798, 88.4596],
    mapX: 56,
    mapY: 38,
    baselineDemand: 5,
    baselineRiders: 2,
    pattern: /axis mall|action area 1|new town|hatibagan crossing|elita garden/i,
  },
  {
    id: 'newtown-aa2',
    label: 'Ecospace / AA2',
    fullName: 'New Town AA2 & Ecospace',
    coords: [22.5809, 88.4848],
    mapX: 74,
    mapY: 28,
    baselineDemand: 4,
    baselineRiders: 3,
    pattern: /ecospace|action area 2|dlf|uniworld|harmony/i,
  },
  {
    id: 'candor-hub',
    label: 'Candor Hub',
    fullName: 'Candor TechSpace & Shapoorji',
    coords: [22.5597, 88.4979],
    mapX: 84,
    mapY: 64,
    baselineDemand: 3,
    baselineRiders: 1,
    pattern: /candor|shapoorji|sukhobrishti/i,
  },
  {
    id: 'vip-chinar',
    label: 'VIP / Chinar Park',
    fullName: 'Chinar Park & VIP Road',
    coords: [22.6256, 88.4316],
    mapX: 46,
    mapY: 16,
    baselineDemand: 4,
    baselineRiders: 2,
    pattern: /chinar park|vip road|greenwood|dum dum|lake town/i,
  },
  {
    id: 'park-street',
    label: 'Park Street',
    fullName: 'Park Street & Park Circus',
    coords: [22.5535, 88.3526],
    mapX: 16,
    mapY: 68,
    baselineDemand: 7,
    baselineRiders: 3,
    pattern: /park street|park circus|park mansions|camac|new market/i,
  },
  {
    id: 'ballygunge',
    label: 'Ballygunge',
    fullName: 'Ballygunge & Gariahat',
    coords: [22.5236, 88.3666],
    mapX: 34,
    mapY: 82,
    baselineDemand: 5,
    baselineRiders: 3,
    pattern: /ballygunge|gariahat|southern avenue|howrah/i,
  },
]);

const ZONE_MAP = new Map(KOLKATA_ZONES.map((z) => [z.id, z]));

export const DEFAULT_ZONE_ID = 'saltlake-sec5';

/** Maps legacy delivery zone IDs from constants.js to micro-zone IDs. */
const LEGACY_ZONE_ALIAS = Object.freeze({
  'kolkata-saltlake': 'saltlake-sec5',
  'kolkata-newtown': 'newtown-aa1',
  'kolkata-parkstreet': 'park-street',
  'kolkata-ballygunge': 'ballygunge',
  'kolkata-dumdum': 'vip-chinar',
  'kolkata-howrah': 'park-street',
});

export const getZoneById = (zoneId) => {
  const canonicalId = LEGACY_ZONE_ALIAS[zoneId] ?? zoneId;
  return ZONE_MAP.get(canonicalId) ?? ZONE_MAP.get(DEFAULT_ZONE_ID);
};

export const resolveZoneIdFromAddress = (address = '', fallback = DEFAULT_ZONE_ID) => {
  const text = String(address || '');
  const match = KOLKATA_ZONES.find((zone) => zone.pattern.test(text));
  return match ? match.id : fallback;
};

/**
 * Symmetric road-adjusted distance estimate (1.28x Haversine factor) between two zones.
 * Guaranteed symmetric: getZoneDistanceKm(a, b) === getZoneDistanceKm(b, a).
 */
export const getZoneDistanceKm = (fromZoneId, toZoneId) => {
  const from = getZoneById(fromZoneId);
  const to = getZoneById(toZoneId);
  if (from.id === to.id) return 0;
  const straightKm = calculateHaversineKm(from.coords, to.coords);
  return Number((straightKm * 1.28).toFixed(1));
};

export const getBaselineDemandMap = () =>
  Object.fromEntries(KOLKATA_ZONES.map((z) => [z.id, z.baselineDemand]));

export const getBaselineRidersMap = () =>
  Object.fromEntries(KOLKATA_ZONES.map((z) => [z.id, z.baselineRiders]));
