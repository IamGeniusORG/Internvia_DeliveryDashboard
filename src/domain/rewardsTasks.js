/**
 * Pure Rewards & Limited-Time One-Time Discount Quest Engine for crave users.
 * Generates unique, realistic, expiring, single-use promo codes applied STRICTLY
 * to the main course food subtotal (never delivery fee, GST, or rider tip).
 */

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const CRAVE_TASKS = Object.freeze([
  {
    id: 'first-bite',
    title: 'First Bite',
    desc: 'Place your first live food order on crave',
    target: 1,
    rewardHint: '20–30% OFF food',
    type: 'percent',
    minVal: 20,
    maxVal: 30,
    maxDiscount: 220,
    minSubtotal: 199,
    ttlHours: 24,
    metric: 'ordersCount',
    accent: 'rose',
  },
  {
    id: 'heart-curator',
    title: 'Taste Curator',
    desc: 'Like 3 favorite restaurants to build your list',
    target: 3,
    rewardHint: '15–25% OFF food',
    type: 'percent',
    minVal: 15,
    maxVal: 25,
    maxDiscount: 160,
    minSubtotal: 199,
    ttlHours: 24,
    metric: 'favoritesCount',
    accent: 'fuchsia',
  },
  {
    id: 'social-foodie',
    title: 'Story Sharer',
    desc: 'Share a restaurant or dish card with friends',
    target: 1,
    rewardHint: 'Flat ₹50–₹100 OFF',
    type: 'flat',
    choices: [50, 75, 100],
    minVal: 50,
    maxVal: 100,
    maxDiscount: 100,
    minSubtotal: 249,
    ttlHours: 18,
    metric: 'sharesCount',
    accent: 'sky',
  },
  {
    id: 'food-explorer',
    title: 'Cuisine Explorer',
    desc: 'Order from 2 different partner restaurants',
    target: 2,
    rewardHint: 'Flat ₹100–₹150 OFF',
    type: 'flat',
    choices: [100, 125, 150],
    minVal: 100,
    maxVal: 150,
    maxDiscount: 150,
    minSubtotal: 299,
    ttlHours: 48,
    metric: 'uniqueRestaurantsCount',
    accent: 'emerald',
  },
  {
    id: 'verified-critic',
    title: 'Honest Foodie',
    desc: 'Publish 1 verified Food & Delivery review',
    target: 1,
    rewardHint: '22–35% OFF food',
    type: 'percent',
    minVal: 22,
    maxVal: 35,
    maxDiscount: 240,
    minSubtotal: 249,
    ttlHours: 36,
    metric: 'reviewsCount',
    accent: 'amber',
  },
  {
    id: 'streak-legend',
    title: 'Feast Streak Vault',
    desc: 'Place 3 orders to unlock the VIP mystery code',
    target: 3,
    rewardHint: 'VIP 35–45% OFF food',
    type: 'percent',
    minVal: 35,
    maxVal: 45,
    maxDiscount: 300,
    minSubtotal: 349,
    ttlHours: 12,
    metric: 'ordersCount',
    accent: 'violet',
  },
]);

export const evaluateTasksProgress = (stats = {}, claimedVouchers = []) => {
  const claimedMap = new Map(
    (claimedVouchers ?? []).map((v) => [v.taskId, v])
  );
  return CRAVE_TASKS.map((task) => {
    const current = Math.max(0, Math.floor(Number(stats[task.metric] ?? 0)));
    const pct = Math.min(100, Math.round((current / task.target) * 100));
    const voucher = claimedMap.get(task.id) ?? null;
    const completed = current >= task.target;
    return {
      ...task,
      current: Math.min(task.target, current),
      rawCurrent: current,
      pct,
      completed,
      claimed: Boolean(voucher),
      voucher,
      claimable: completed && !voucher,
    };
  });
};

export const generateOneTimeVoucher = (
  task,
  nowMs = Date.now(),
  rng = Math.random
) => {
  let value;
  if (Array.isArray(task.choices) && task.choices.length > 0) {
    value = task.choices[Math.floor(rng() * task.choices.length)];
  } else {
    const span = Math.max(0, task.maxVal - task.minVal);
    const rawVal = task.minVal + Math.round(rng() * span);
    value = task.type === 'flat' ? Math.round(rawVal / 5) * 5 : rawVal;
  }

  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  }

  // Real, readable code names reflecting the exact discount value
  const code =
    task.type === 'flat'
      ? `FLAT${value}-${suffix}`
      : `CRAVE${value}-${suffix}`;

  const ttlHours = Math.max(1, Number(task.ttlHours) || 24);
  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + ttlHours * 60 * 60 * 1000).toISOString();

  return {
    code,
    taskId: task.id,
    taskTitle: task.title,
    type: task.type, // 'percent' | 'flat'
    value,
    appliesTo: 'food_subtotal',
    maxDiscount: task.maxDiscount ?? value,
    minSubtotal: task.minSubtotal ?? 199,
    ttlHours,
    label:
      task.type === 'flat'
        ? `₹${value} OFF food`
        : `${value}% OFF food`,
    used: false,
    usedAt: null,
    usedOrderId: null,
    createdAt,
    expiresAt,
  };
};

export const validateOneTimeVoucher = (
  code,
  vouchers = [],
  foodSubtotal = 0,
  nowMs = Date.now()
) => {
  const safeSubtotal = Math.max(0, Number(foodSubtotal) || 0);
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discount: 0, voucher: null, error: 'Enter a promo code.' };
  }
  const voucher = (vouchers ?? []).find(
    (v) => String(v.code || '').toUpperCase() === normalized
  );
  if (!voucher) {
    return { valid: false, discount: 0, voucher: null, error: 'Code not found.' };
  }
  if (voucher.used) {
    return {
      valid: false,
      discount: 0,
      voucher,
      error: `${voucher.code} has already been used (one-time code).`,
    };
  }
  const expMs = new Date(voucher.expiresAt).getTime();
  if (!Number.isFinite(expMs) || expMs <= nowMs) {
    return {
      valid: false,
      discount: 0,
      voucher,
      error: `${voucher.code} has expired.`,
    };
  }
  if (safeSubtotal < Number(voucher.minSubtotal || 0)) {
    return {
      valid: false,
      discount: 0,
      voucher,
      error: `Add ₹${Number(voucher.minSubtotal) - safeSubtotal} more in food items to unlock ${voucher.code}.`,
    };
  }
  // Discount applies STRICTLY to the main food subtotal (never delivery, GST, or tip!)
  const discount =
    voucher.type === 'flat'
      ? Math.min(safeSubtotal, Number(voucher.value) || 0)
      : Math.min(
          safeSubtotal,
          Number(voucher.maxDiscount ?? safeSubtotal),
          Math.round((safeSubtotal * (Number(voucher.value) || 0)) / 100)
        );
  return { valid: true, discount: Math.max(0, discount), voucher, error: '' };
};

export const formatExpiryCountdown = (expiresAtIso, nowMs = Date.now()) => {
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'Expired';
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h left`;
  }
  return `${hours}h ${String(mins).padStart(2, '0')}m left`;
};
