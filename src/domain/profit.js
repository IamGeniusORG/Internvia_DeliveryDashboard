import { getZoneDistanceKm, resolveZoneIdFromAddress, DEFAULT_ZONE_ID } from '@/domain/zones';

export const DEFAULT_RIDER_SETTINGS = Object.freeze({
  mileageKmpl: 48,
  fuelPricePerLiter: 105,
  wearCostPerKm: 0.5,
  targetHourlyRate: 140,
  minNetProfit: 35,
  dailyDepositCap: 2000,
  returnZoneBiasEnabled: false,
  returnZoneId: 'newtown-aa1',
  currentZoneId: DEFAULT_ZONE_ID,
  simulateOffline: false,
});

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Pure Net "True Profit" & Accept/Borderline/Skip decision engine.
 * Accounts for pickup dead-miles, drop distance, optional return dead-miles,
 * fuel burn, vehicle wear, and predicted unpaid kitchen wait time.
 */
export const computeTrueProfit = (order, riderSettings = {}) => {
  const settings = { ...DEFAULT_RIDER_SETTINGS, ...riderSettings };
  const pickupZoneId =
    order?.pickupZoneId ?? resolveZoneIdFromAddress(order?.pickupAddress, settings.currentZoneId);
  const dropZoneId =
    order?.dropZoneId ?? resolveZoneIdFromAddress(order?.dropoffAddress, pickupZoneId);

  const rawPickupKm =
    typeof order?.pickupKm === 'number'
      ? Math.max(0, order.pickupKm)
      : Math.max(0.6, getZoneDistanceKm(settings.currentZoneId, pickupZoneId));
  const pickupKm = round2(rawPickupKm);
  const dropKm = round2(Math.max(0.5, Number(order?.distanceKm) || 2.5));

  const returnDeadKm = settings.returnZoneBiasEnabled
    ? round2(getZoneDistanceKm(dropZoneId, settings.returnZoneId))
    : 0;

  const totalKm = round2(pickupKm + dropKm + returnDeadKm);
  const mileage = Math.max(1, Number(settings.mileageKmpl) || DEFAULT_RIDER_SETTINGS.mileageKmpl);
  const rawFuelPrice = Number(settings.fuelPricePerLiter);
  const fuelPrice = Math.max(
    0,
    Number.isFinite(rawFuelPrice) ? rawFuelPrice : DEFAULT_RIDER_SETTINGS.fuelPricePerLiter
  );
  const rawWearPerKm = Number(settings.wearCostPerKm);
  const wearPerKm = Math.max(
    0,
    Number.isFinite(rawWearPerKm) ? rawWearPerKm : DEFAULT_RIDER_SETTINGS.wearCostPerKm
  );

  const fuelCost = round2((totalKm / mileage) * fuelPrice);
  const wearCost = round2(totalKm * wearPerKm);

  const grossPayout =
    typeof order?.grossPayout === 'number'
      ? order.grossPayout
      : (Number(order?.baseFare) || 0) + (Number(order?.tip) || 0);

  const netProfit = round2(grossPayout - fuelCost - wearCost);

  const travelMinutes = Math.max(
    1,
    Number(order?.travelMinutes) || Math.round(dropKm * 4 + pickupKm * 2.5)
  );
  const predictedWaitMinutes = Math.max(0, Number(order?.predictedWaitMinutes) || 0);
  const totalMinutes = Math.max(1, travelMinutes + predictedWaitMinutes);
  const hourlyRate = Math.round((netProfit / totalMinutes) * 60);

  const targetHourly = Math.max(1, Number(settings.targetHourlyRate) || DEFAULT_RIDER_SETTINGS.targetHourlyRate);
  const rawMinNet = Number(settings.minNetProfit);
  const minNet = Number.isFinite(rawMinNet) ? rawMinNet : DEFAULT_RIDER_SETTINGS.minNetProfit;

  const headingHome = settings.returnZoneBiasEnabled && returnDeadKm <= 2.2;
  const deadEndPenalty = settings.returnZoneBiasEnabled && returnDeadKm >= 4.5;

  let verdict = 'borderline';
  let reason = `₹${hourlyRate}/hr after fuel & ${predictedWaitMinutes}m wait`;

  if (netProfit >= minNet && hourlyRate >= targetHourly && !deadEndPenalty) {
    verdict = 'accept';
    reason = headingHome
      ? `Heading toward return zone · ${returnDeadKm.toFixed(1)} km away`
      : `Strong ₹${hourlyRate}/hr net margin`;
  } else if (netProfit < minNet || hourlyRate < targetHourly * 0.72 || (deadEndPenalty && hourlyRate < targetHourly * 1.15)) {
    verdict = 'skip';
    if (deadEndPenalty) {
      reason = `Dead-end drop adds ${returnDeadKm.toFixed(1)} km return`;
    } else if (netProfit < minNet) {
      reason = `Only ₹${Math.round(netProfit)} net after ₹${Math.round(fuelCost)} fuel`;
    } else {
      reason = `Low ₹${hourlyRate}/hr after ~${predictedWaitMinutes}m wait`;
    }
  } else if (headingHome) {
    verdict = 'accept';
    reason = `Close to return zone (${returnDeadKm.toFixed(1)} km)`;
  } else if (predictedWaitMinutes >= 10) {
    reason = `Borderline due to ~${predictedWaitMinutes}m kitchen wait`;
  }

  return {
    pickupZoneId,
    dropZoneId,
    pickupKm,
    dropKm,
    returnDeadKm,
    totalKm,
    fuelCost,
    wearCost,
    grossPayout: round2(grossPayout),
    netProfit,
    travelMinutes,
    predictedWaitMinutes,
    totalMinutes,
    hourlyRate,
    headingHome,
    deadEndPenalty,
    verdict,
    reason,
  };
};
