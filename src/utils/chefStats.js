import { DAILY_TIME_SLOTS, ORDER_STATUS } from '@/utils/constants';
import { getOrderThumbnail } from '@/utils/orderMedia';

const hashString = (value = '') => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 100000;
  }
  return Math.abs(hash);
};

export const orderBelongsToKitchen = (order, kitchen) => {
  if (!order || !kitchen) return false;
  const orderName = order.restaurantName.toLowerCase();
  const kitchenName = kitchen.name.toLowerCase();
  if (orderName === kitchenName) return true;
  const kitchenToken = kitchenName.split(/\s+/)[0];
  return kitchenToken.length >= 4 && orderName.includes(kitchenToken);
};

export const getKitchenDishImage = (dish, fallbackImage) => {
  if (dish?.image) return dish.image;
  return getOrderThumbnail(dish?.name ?? '') || fallbackImage;
};

/**
 * Computes distinct, live kitchen metrics combining a deterministic baseline
 * for each restaurant with real-time orders from DashboardContext so switching
 * kitchens immediately transforms every KPI, chart bar, and payout balance.
 */
export const computeKitchenStats = (kitchen, allOrders) => {
  const seed = hashString(kitchen.id);
  const kitchenOrders = allOrders.filter((order) =>
    orderBelongsToKitchen(order, kitchen)
  );

  const liveRunning = kitchenOrders.filter(
    (order) =>
      order.status === ORDER_STATUS.ACCEPTED ||
      order.status === ORDER_STATUS.PICKED_UP
  );
  const livePending = kitchenOrders.filter(
    (order) => order.status === ORDER_STATUS.PENDING
  );
  const liveDelivered = kitchenOrders.filter(
    (order) => order.status === ORDER_STATUS.DELIVERED
  );

  const baseFulfilled = kitchen.isOpen ? 8 + (seed % 18) : 4 + (seed % 6);
  const baseRevenue = baseFulfilled * (kitchen.priceForOne + 45);
  const liveRevenue = liveDelivered.reduce(
    (sum, order) => sum + (order.customerPaid ?? order.baseFare * 4),
    0
  );

  const ratedLive = liveDelivered.filter(
    (order) => typeof order.rating === 'number'
  );
  const avgRating =
    ratedLive.length > 0
      ? Number(
          (
            (kitchen.rating * 6 +
              ratedLive.reduce((sum, item) => sum + item.rating, 0)) /
            (6 + ratedLive.length)
          ).toFixed(1)
        )
      : kitchen.rating;

  // Build unique 7-slot curve per kitchen + live delivered revenue overlay
  const peakIdx = 1 + (seed % 5); // distinct lunch/evening peak slot per kitchen
  const chartData = DAILY_TIME_SLOTS.map((slot, index) => {
    const distance = Math.abs(index - peakIdx);
    const wave = Math.max(0.28, 1 - distance * 0.22);
    const multiplier = kitchen.isOpen ? wave : wave * 0.35;
    const baseSlotRev = Math.round(
      ((baseRevenue / DAILY_TIME_SLOTS.length) * (0.75 + multiplier))
    );

    const liveSlotRev = liveDelivered
      .filter((order) => {
        if (!order.deliveredAt) return false;
        const h = new Date(order.deliveredAt).getHours();
        return h >= slot.startHour && h < slot.endHour;
      })
      .reduce(
        (sum, order) => sum + (order.customerPaid ?? order.baseFare * 4),
        0
      );

    return {
      label: slot.label,
      shortLabel: slot.label.split('–')[0],
      revenue: baseSlotRev + liveSlotRev,
    };
  });

  const avgPrepMins = 12 + (seed % 14);
  const topSellerName =
    kitchen.menu.find((item) => item.bestSeller)?.name ??
    kitchen.menu[0]?.name ??
    'Signature Dish';

  return {
    kitchenOrders,
    liveRunning,
    livePending,
    liveDelivered,
    runningCount: liveRunning.length + (kitchen.isOpen ? 1 + (seed % 3) : 0),
    pendingCount: livePending.length,
    fulfilledCount: baseFulfilled + liveDelivered.length,
    totalRevenue: baseRevenue + liveRevenue,
    avgRating,
    reviewCount: 42 + (seed % 95) + ratedLive.length,
    avgPrepMins,
    topSellerName,
    chartData,
  };
};
