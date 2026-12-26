import {
  DAILY_TIME_SLOTS,
  INCENTIVE_TIERS,
  ORDER_FILTERS,
  ORDER_STATUS,
} from '@/utils/constants';
import { isCashPayment } from '@/shared/orderWorkflow';

export const getOrderPayout = (order) =>
  (order?.baseFare ?? 0) + (order?.tip ?? 0);

export const filterOrders = (orders, activeFilter) => {
  if (!Array.isArray(orders)) return [];
  switch (activeFilter) {
    case ORDER_FILTERS.PENDING:
      return orders.filter((order) => order.status === ORDER_STATUS.PENDING);
    case ORDER_FILTERS.ACTIVE:
      return orders.filter(
        (order) =>
          order.status === ORDER_STATUS.ACCEPTED ||
          order.status === ORDER_STATUS.PICKED_UP
      );
    case ORDER_FILTERS.DELIVERED:
      return orders.filter((order) => order.status === ORDER_STATUS.DELIVERED);
    case ORDER_FILTERS.ALL:
    default:
      return orders;
  }
};

export const getOrderCounts = (orders) => {
  const counts = {
    [ORDER_FILTERS.ALL]: orders.length,
    [ORDER_FILTERS.PENDING]: 0,
    [ORDER_FILTERS.ACTIVE]: 0,
    [ORDER_FILTERS.DELIVERED]: 0,
  };

  for (const order of orders) {
    if (order.status === ORDER_STATUS.PENDING) {
      counts[ORDER_FILTERS.PENDING] += 1;
    } else if (
      order.status === ORDER_STATUS.ACCEPTED ||
      order.status === ORDER_STATUS.PICKED_UP
    ) {
      counts[ORDER_FILTERS.ACTIVE] += 1;
    } else if (order.status === ORDER_STATUS.DELIVERED) {
      counts[ORDER_FILTERS.DELIVERED] += 1;
    }
  }

  return counts;
};

export const calculateIncentiveState = (completedCount) => {
  let currentTier = null;
  let nextTier = null;

  for (const tier of INCENTIVE_TIERS) {
    if (completedCount >= tier.minOrders) {
      currentTier = tier;
    } else if (!nextTier) {
      nextTier = tier;
    }
  }

  const incentiveBonus = currentTier ? currentTier.bonus : 0;
  const maxTierOrders = INCENTIVE_TIERS[INCENTIVE_TIERS.length - 1].minOrders;
  const tierProgressPct = Math.min(
    100,
    Math.round((completedCount / maxTierOrders) * 100)
  );
  const ordersToNextTier = nextTier ? nextTier.minOrders - completedCount : 0;

  return {
    incentiveBonus,
    currentTier,
    nextTier,
    ordersToNextTier,
    tierProgressPct,
    maxTierOrders,
  };
};

export const calculateEarningsSummary = (orders, weeklyEarnings = []) => {
  const deliveredOrders = orders.filter(
    (order) => order.status === ORDER_STATUS.DELIVERED
  );

  const baseFare = deliveredOrders.reduce(
    (sum, order) => sum + (order.baseFare ?? 0),
    0
  );
  const tips = deliveredOrders.reduce((sum, order) => sum + (order.tip ?? 0), 0);
  const completedCount = deliveredOrders.length;
  const incentive = calculateIncentiveState(completedCount);
  const totalPayout = baseFare + tips + incentive.incentiveBonus;
  const totalDistanceKm = deliveredOrders.reduce(
    (sum, order) => sum + (order.distanceKm ?? 0),
    0
  );

  let cashCollected = 0;
  let digitalCollected = 0;
  let cashOrdersCount = 0;
  let digitalOrdersCount = 0;

  for (const order of deliveredOrders) {
    const payout = getOrderPayout(order);
    if (isCashPayment(order)) {
      cashCollected += payout;
      cashOrdersCount += 1;
    } else {
      digitalCollected += payout;
      digitalOrdersCount += 1;
    }
  }

  const yesterdayEntry =
    Array.isArray(weeklyEarnings) && weeklyEarnings.length > 0
      ? weeklyEarnings[weeklyEarnings.length - 1]
      : null;
  const yesterdayPayout = yesterdayEntry?.payout ?? 0;
  const deltaVsYesterdayPct =
    yesterdayPayout > 0
      ? Math.round(((totalPayout - yesterdayPayout) / yesterdayPayout) * 100)
      : null;

  return {
    completedCount,
    baseFare,
    tips,
    ...incentive,
    totalPayout,
    cashCollected,
    digitalCollected,
    cashOrdersCount,
    digitalOrdersCount,
    yesterdayPayout,
    deltaVsYesterdayPct,
    totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    avgPayoutPerOrder:
      completedCount > 0 ? Math.round(totalPayout / completedCount) : 0,
  };
};

export const calculatePartnerMetrics = (
  orders,
  rejectedCount = 0,
  dailyTargetOrders = 10
) => {
  const deliveredOrders = orders.filter(
    (order) => order.status === ORDER_STATUS.DELIVERED
  );
  const acceptedOrDoneCount = orders.filter(
    (order) => order.status !== ORDER_STATUS.PENDING
  ).length;

  const ratedOrders = deliveredOrders.filter(
    (order) => typeof order.rating === 'number'
  );
  const customerRating =
    ratedOrders.length > 0
      ? Number(
          (
            ratedOrders.reduce((sum, order) => sum + order.rating, 0) /
            ratedOrders.length
          ).toFixed(2)
        )
      : 4.8;

  const timedOrders = deliveredOrders.filter(
    (order) => typeof order.actualMins === 'number'
  );
  const onTimeCount = timedOrders.filter(
    (order) => order.actualMins <= order.estimatedMins
  ).length;
  const onTimeRate =
    timedOrders.length > 0
      ? Math.round((onTimeCount / timedOrders.length) * 100)
      : 100;

  const avgDeliveryMins =
    timedOrders.length > 0
      ? Math.round(
          timedOrders.reduce((sum, order) => sum + order.actualMins, 0) /
            timedOrders.length
        )
      : 0;

  const totalDecisionCount = acceptedOrDoneCount + rejectedCount;
  const acceptanceRate =
    totalDecisionCount > 0
      ? Math.round((acceptedOrDoneCount / totalDecisionCount) * 100)
      : 100;

  const completedCount = deliveredOrders.length;
  const safeTarget = dailyTargetOrders > 0 ? dailyTargetOrders : 1;
  const targetProgressPct = Math.min(
    100,
    Math.round((completedCount / safeTarget) * 100)
  );

  const badges = [];
  if (customerRating >= 4.7) {
    badges.push({
      id: 'top-rated',
      label: 'Top Rated Partner',
      description: 'Maintaining a 4.7+ customer rating this shift.',
      tone: 'amber',
    });
  }
  if (onTimeRate >= 85) {
    badges.push({
      id: 'on-time-pro',
      label: 'On-Time Pro',
      description: 'Delivering consistently ahead of ETA targets.',
      tone: 'emerald',
    });
  }
  if (acceptanceRate >= 80) {
    badges.push({
      id: 'peak-ready',
      label: 'Peak Hour Ready',
      description: 'High acceptance rate unlocks priority rush orders.',
      tone: 'blue',
    });
  }
  if (completedCount >= safeTarget) {
    badges.push({
      id: 'target-crusher',
      label: 'Daily Goal Unlocked',
      description: `Completed all ${safeTarget} target deliveries today.`,
      tone: 'brand',
    });
  }

  const feedbackSummary = [];
  if (ratedOrders.length > 0) {
    const fiveStarCount = ratedOrders.filter((order) => order.rating >= 4.9).length;
    feedbackSummary.push({
      id: 'avg-stars',
      label: `${customerRating.toFixed(1)} avg · ${ratedOrders.length} rated`,
      tone: 'amber',
    });
    if (fiveStarCount > 0) {
      feedbackSummary.push({
        id: 'five-star',
        label: `${fiveStarCount} top-rated drop-offs`,
        tone: 'emerald',
      });
    }
  }
  if (timedOrders.length > 0) {
    feedbackSummary.push({
      id: 'on-time-streak',
      label: `${onTimeCount}/${timedOrders.length} beat ETA`,
      tone: onTimeRate >= 80 ? 'emerald' : 'amber',
    });
  }
  if (acceptedOrDoneCount > 0) {
    feedbackSummary.push({
      id: 'accept-health',
      label: `${acceptanceRate}% acceptance`,
      tone: acceptanceRate >= 80 ? 'emerald' : 'crimson',
    });
  }

  return {
    customerRating,
    ratedCount: ratedOrders.length,
    onTimeRate,
    onTimeCount,
    acceptanceRate,
    avgDeliveryMins,
    completedCount,
    dailyTargetOrders: safeTarget,
    targetProgressPct,
    rejectedCount,
    acceptedOrDoneCount,
    badges,
    feedbackSummary,
  };
};

export const buildDailyChartData = (orders) => {
  const buckets = DAILY_TIME_SLOTS.map((slot) => ({
    label: slot.label,
    payout: 0,
    orders: 0,
    startHour: slot.startHour,
    endHour: slot.endHour,
  }));

  for (const order of orders) {
    if (order.status !== ORDER_STATUS.DELIVERED || !order.deliveredAt) continue;
    const date = new Date(order.deliveredAt);
    if (Number.isNaN(date.getTime())) continue;
    const hour = date.getHours();

    const matched =
      buckets.find(
        (bucket) => hour >= bucket.startHour && hour < bucket.endHour
      ) ?? buckets[buckets.length - 1];

    matched.payout += getOrderPayout(order);
    matched.orders += 1;
  }

  return buckets.map(({ label, payout, orders: orderCount }) => ({
    label,
    payout,
    orders: orderCount,
  }));
};

export const buildWeeklyChartData = (
  weeklyEarnings,
  todayPayout,
  todayOrders
) => {
  const historical = Array.isArray(weeklyEarnings) ? weeklyEarnings : [];
  return [
    ...historical.map((item) => ({
      label: item.day,
      payout: item.payout,
      orders: item.orders,
      isToday: false,
    })),
    {
      label: 'Today',
      payout: todayPayout,
      orders: todayOrders,
      isToday: true,
    },
  ];
};
