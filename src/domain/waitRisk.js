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
