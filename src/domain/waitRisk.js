/**
 * Pure Unpaid Kitchen-Wait Meter & Delay Risk Index calculator.
 */

export const computeWaitRisk = (
  activeUnpackedTickets = 0,
  avgPrepMinutes = 14,
  stockRisk = null
) => {
  const tickets = Math.max(0, Number(activeUnpackedTickets) || 0);
  const prep = Math.max(6, Number(avgPrepMinutes) || 14);
  const stockDelayMins =
    stockRisk?.level === 'high' ? 8 : stockRisk?.level === 'low' ? 4 : 0;

  const estWaitMinutes = Math.round(
    Math.min(28, 2 + tickets * 2.8 + (prep > 18 ? 3 : 0) + stockDelayMins)
  );

  if (estWaitMinutes >= 12 || stockRisk?.level === 'high') {
    return {
      level: 'jammed',
      label: `Jammed · ~${estWaitMinutes}m wait`,
      estWaitMinutes,
      reason:
        stockRisk?.reason ||
        `${tickets} unpacked tickets queued at kitchen`,
    };
  }

  if (estWaitMinutes >= 7 || tickets >= 2 || stockRisk?.level === 'low') {
    return {
      level: 'busy',
      label: `Busy · ~${estWaitMinutes}m wait`,
      estWaitMinutes,
      reason:
        stockRisk?.reason ||
        `${tickets} active ticket${tickets === 1 ? '' : 's'} ahead`,
    };
  }

  return {
    level: 'low',
    label: `Quick · ~${estWaitMinutes}m wait`,
    estWaitMinutes,
    reason: 'Kitchen queue is clear',
  };
};

/**
 * Aggregates Dexie wait_logs rows into a "Slowest Kitchens Today" ranking
 * sorted descending by average pickup wait minutes.
 */
export const aggregateSlowestKitchens = (waitLogs = []) => {
  const byKitchen = new Map();
  for (const log of waitLogs) {
    const key = log.restaurantId || log.restaurantName;
    if (!key) continue;
    const wait = Math.max(0, Number(log.waitMinutes) || 0);
    const current = byKitchen.get(key) ?? {
      restaurantId: key,
      restaurantName: log.restaurantName || 'Unknown Kitchen',
      totalWait: 0,
      maxWait: 0,
      pickups: 0,
    };
    current.totalWait += wait;
    current.maxWait = Math.max(current.maxWait, wait);
    current.pickups += 1;
    byKitchen.set(key, current);
  }

  return Array.from(byKitchen.values())
    .map((entry) => {
      const avgWaitMins = Number((entry.totalWait / entry.pickups).toFixed(1));
      const severity = avgWaitMins >= 10 ? 'high' : avgWaitMins >= 6 ? 'medium' : 'low';
      return {
        restaurantId: entry.restaurantId,
        restaurantName: entry.restaurantName,
        avgWaitMins,
        maxWaitMins: entry.maxWait,
        pickups: entry.pickups,
        severity,
      };
    })
    .sort((a, b) => b.avgWaitMins - a.avgWaitMins || b.maxWaitMins - a.maxWaitMins);
};
