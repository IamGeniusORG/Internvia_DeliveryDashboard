import {
  KOLKATA_ZONES,
  DEFAULT_ZONE_ID,
  getBaselineDemandMap,
  getBaselineRidersMap,
  getZoneDistanceKm,
  resolveZoneIdFromAddress,
} from '@/domain/zones';

/**
 * Pure "Where to Park Next" Demand-to-Rider Heatmap scorer.
 * Scores each Kolkata zone by (pending orders / active riders) minus travel distance.
 */
export const scoreDemandZones = (
  pendingOrders = [],
  baselineDemand = getBaselineDemandMap(),
  activeRidersByZone = getBaselineRidersMap(),
  riderCurrentZoneId = DEFAULT_ZONE_ID
) => {
  const liveDemand = {};
  for (const order of pendingOrders) {
    const zId =
      order?.pickupZoneId ??
      resolveZoneIdFromAddress(order?.pickupAddress, DEFAULT_ZONE_ID);
    liveDemand[zId] = (liveDemand[zId] ?? 0) + 1;
  }

  const rawRows = KOLKATA_ZONES.map((zone) => {
    const pendingCount = (liveDemand[zone.id] ?? 0) + (baselineDemand[zone.id] ?? 0);
    const activeRiders = Math.max(1, Number(activeRidersByZone[zone.id] ?? zone.baselineRiders) || 1);
    const ordersPerRider = Number((pendingCount / activeRiders).toFixed(2));
    const travelKm = getZoneDistanceKm(riderCurrentZoneId, zone.id);
    const rawScore = ordersPerRider * 22 - travelKm * 1.9;
    const expectedWaitMin = Math.max(2, Math.round(16 / Math.max(0.5, ordersPerRider)));

    return {
      ...zone,
      pendingCount,
      livePendingCount: liveDemand[zone.id] ?? 0,
      activeRiders,
      ordersPerRider,
      travelKm,
      expectedWaitMin,
      rawScore,
    };
  });

  const minRaw = Math.min(...rawRows.map((r) => r.rawScore));
  const maxRaw = Math.max(...rawRows.map((r) => r.rawScore));
  const span = Math.max(1, maxRaw - minRaw);

  return rawRows
    .map((row) => {
      const heatScore = Math.max(0, Math.min(100, Math.round(((row.rawScore - minRaw) / span) * 100)));
      const level = heatScore >= 70 ? 'hot' : heatScore >= 40 ? 'warm' : 'quiet';
      return {
        ...row,
        heatScore,
        level,
      };
    })
    .sort((a, b) => b.heatScore - a.heatScore || a.travelKm - b.travelKm);
};
