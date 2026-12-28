import Dexie from 'dexie';
import { RESTAURANTS } from '@/data/restaurants';
import { DEFAULT_RIDER_SETTINGS } from '@/domain/profit';

export const FLEET_DB_NAME = 'FleetPulseDB';

/**
 * Single client-side transactional IndexedDB database (Dexie.js).
 * Zero server / zero COOP-COEP headers needed — works directly on Vercel static hosts.
 *
 * Tables:
 *  - ingredients: raw kitchen inventory (onHandQty, reservedQty, reorderThreshold)
 *  - recipes: BOM mappings linking every menu dish to raw ingredients
 *  - stock_ledger: append-only immutable audit log
 *  - stock_reservations: per-order holds (held -> committed | released)
 *  - outbox: offline-first queued rider actions with conflict tracking
 *  - wait_logs: recorded kitchen wait durations per pickup
 *  - settings: persisted rider bike profile, COD cap, return-zone bias, offline flag
 */
export const createFleetDb = (name = FLEET_DB_NAME) => {
  const database = new Dexie(name);
  database.version(1).stores({
    ingredients: 'id, name, unit, updatedAt',
    recipes: 'id, dishId, ingredientId, [dishId+ingredientId]',
    stock_ledger: '++id, ingredientId, reason, orderId, createdAt',
    stock_reservations: 'id, orderId, ingredientId, status, createdAt',
    outbox: '++id, opId, orderId, action, status, clientTimestamp',
    wait_logs: '++id, orderId, restaurantId, restaurantName, pickedUpAt',
    settings: 'key',
  });
  database.version(2).stores({
    ingredients: 'id, name, unit, updatedAt',
    recipes: 'id, dishId, ingredientId, [dishId+ingredientId]',
    stock_ledger: '++id, ingredientId, reason, orderId, createdAt',
    stock_reservations: 'id, orderId, ingredientId, status, createdAt',
    outbox: '++id, opId, orderId, action, status, clientTimestamp',
    wait_logs: '++id, orderId, restaurantId, restaurantName, pickedUpAt',
    settings: 'key',
    reviews: '++id, orderId, restaurantId, restaurantName, customerName, foodRating, deliveryRating, createdAt',
    partners: 'id, role, email, restaurantId, createdAt',
  });
  database.version(3).stores({
    ingredients: 'id, name, unit, updatedAt',
    recipes: 'id, dishId, ingredientId, [dishId+ingredientId]',
    stock_ledger: '++id, ingredientId, reason, orderId, createdAt',
    stock_reservations: 'id, orderId, ingredientId, status, createdAt',
    outbox: '++id, opId, orderId, action, status, clientTimestamp',
    wait_logs: '++id, orderId, restaurantId, restaurantName, pickedUpAt',
    settings: 'key',
    reviews: '++id, orderId, restaurantId, restaurantName, customerName, foodRating, deliveryRating, createdAt',
    partners: 'id, role, email, restaurantId, createdAt',
    vouchers: 'code, taskId, used, expiresAt, createdAt',
  });
  return database;
};

export const db = createFleetDb();

const isoMinutesAgo = (mins) => new Date(Date.now() - mins * 60 * 1000).toISOString();

export const buildSeedIngredients = (nowIso = new Date().toISOString()) => [
  { id: 'ing-rice', name: 'Basmati Rice', unit: 'g', onHandQty: 4200, reservedQty: 360, reorderThreshold: 1200, costPerUnit: 0.14, updatedAt: nowIso },
  { id: 'ing-chicken', name: 'Chicken Breast', unit: 'g', onHandQty: 3400, reservedQty: 400, reorderThreshold: 1000, costPerUnit: 0.34, updatedAt: nowIso },
  { id: 'ing-mutton', name: 'Tender Mutton', unit: 'g', onHandQty: 1900, reservedQty: 0, reorderThreshold: 700, costPerUnit: 0.85, updatedAt: nowIso },
  { id: 'ing-paneer', name: 'Fresh Paneer', unit: 'g', onHandQty: 780, reservedQty: 0, reorderThreshold: 800, costPerUnit: 0.42, updatedAt: nowIso },
  // Intentionally low stock (4 pcs left!) so Burn-Rate ETA & Auto-86 demo trigger immediately
  { id: 'ing-bun', name: 'Burger Bun', unit: 'pcs', onHandQty: 4, reservedQty: 0, reorderThreshold: 8, costPerUnit: 12, updatedAt: nowIso },
  { id: 'ing-dough', name: 'Pizza Dough', unit: 'pcs', onHandQty: 18, reservedQty: 1, reorderThreshold: 6, costPerUnit: 22, updatedAt: nowIso },
  { id: 'ing-cheese', name: 'Mozzarella', unit: 'g', onHandQty: 1650, reservedQty: 120, reorderThreshold: 500, costPerUnit: 0.55, updatedAt: nowIso },
  { id: 'ing-wrap', name: 'Flatbread Wrap', unit: 'pcs', onHandQty: 26, reservedQty: 0, reorderThreshold: 8, costPerUnit: 14, updatedAt: nowIso },
  { id: 'ing-noodle', name: 'Noodles & Ramen', unit: 'g', onHandQty: 2200, reservedQty: 0, reorderThreshold: 600, costPerUnit: 0.18, updatedAt: nowIso },
  { id: 'ing-sushi', name: 'Sushi Rice & Nori', unit: 'g', onHandQty: 1500, reservedQty: 0, reorderThreshold: 450, costPerUnit: 0.48, updatedAt: nowIso },
  { id: 'ing-dosa', name: 'Dosa Batter', unit: 'ml', onHandQty: 2600, reservedQty: 0, reorderThreshold: 800, costPerUnit: 0.12, updatedAt: nowIso },
  { id: 'ing-waffle', name: 'Waffle & Cake Mix', unit: 'g', onHandQty: 2100, reservedQty: 0, reorderThreshold: 600, costPerUnit: 0.25, updatedAt: nowIso },
  { id: 'ing-box', name: 'Packaging Box', unit: 'pcs', onHandQty: 85, reservedQty: 7, reorderThreshold: 20, costPerUnit: 6, updatedAt: nowIso },
  { id: 'ing-dip', name: 'Chutney & Dip', unit: 'pcs', onHandQty: 62, reservedQty: 3, reorderThreshold: 18, costPerUnit: 5, updatedAt: nowIso },
];

/**
 * Generates deterministic recipe BOM mappings across every dish in src/data/restaurants.js
 * so Auto-86 propagation works authentically across the entire 121-dish catalog.
 */
export const buildSeedRecipes = (restaurants = RESTAURANTS) => {
  const recipes = [];
  const pushRow = (dishId, ingredientId, qtyPerServing) => {
    recipes.push({
      id: `${dishId}__${ingredientId}`,
      dishId,
      ingredientId,
      qtyPerServing,
    });
  };

  for (const restaurant of restaurants) {
    for (const item of restaurant.menu ?? []) {
      const label = `${item.name} ${item.desc ?? ''}`.toLowerCase();
      let matchedAny = false;

      if (/biryani|fried rice|thali|salmon rice/.test(label)) {
        pushRow(item.id, 'ing-rice', 180);
        matchedAny = true;
      }
      if (/mutton/.test(label)) {
        pushRow(item.id, 'ing-mutton', 190);
        matchedAny = true;
      } else if (/chicken|tikka|kebab|tandoori|kung pao/.test(label)) {
        pushRow(item.id, 'ing-chicken', 180);
        matchedAny = true;
      }
      if (/paneer|chhanar/.test(label)) {
        pushRow(item.id, 'ing-paneer', 160);
        matchedAny = true;
      }
      if (/burger/.test(label)) {
        pushRow(item.id, 'ing-bun', 1);
        pushRow(item.id, 'ing-cheese', 40);
        matchedAny = true;
      }
      if (/pizza|margherita|pepperoni/.test(label)) {
        pushRow(item.id, 'ing-dough', 1);
        pushRow(item.id, 'ing-cheese', 120);
        matchedAny = true;
      }
      if (/roll|kathi|enchilada|taco|tortilla|luchi|bhature|puri/.test(label)) {
        pushRow(item.id, 'ing-wrap', 1);
        matchedAny = true;
      }
      if (/ramen|noodle|pasta|penne|tantanmen/.test(label)) {
        pushRow(item.id, 'ing-noodle', 160);
        matchedAny = true;
      }
      if (/sushi|nigiri|maki|tempura|salmon/.test(label)) {
        pushRow(item.id, 'ing-sushi', 140);
        matchedAny = true;
      }
      if (/dosa/.test(label)) {
        pushRow(item.id, 'ing-dosa', 180);
        matchedAny = true;
      }
      if (/waffle|pancake|brownie|cake|sundae|tiramisu|truffle/.test(label)) {
        pushRow(item.id, 'ing-waffle', 130);
        matchedAny = true;
      }

      if (!matchedAny) {
        pushRow(item.id, item.isVeg ? 'ing-paneer' : 'ing-chicken', 120);
      }

      // Every dish gets a packaging box; savoury dishes include chutney/dip
      pushRow(item.id, 'ing-box', 1);
      if (!/waffle|pancake|brownie|cake|sundae/.test(label)) {
        pushRow(item.id, 'ing-dip', 1);
      }
    }
  }

  return recipes;
};

export const buildSeedLedger = () => [
  { ingredientId: 'ing-rice', delta: -540, reason: 'order_commit', orderId: 'ORD-8484', actor: 'Leo Park', note: '3 biryani portions packed', createdAt: isoMinutesAgo(95) },
  { ingredientId: 'ing-chicken', delta: -540, reason: 'order_commit', orderId: 'ORD-8484', actor: 'Leo Park', note: '3 chicken mains packed', createdAt: isoMinutesAgo(95) },
  { ingredientId: 'ing-bun', delta: -4, reason: 'order_commit', orderId: 'ORD-8469', actor: 'Leo Park', note: 'Smash burger batch packed', createdAt: isoMinutesAgo(82) },
  { ingredientId: 'ing-paneer', delta: -480, reason: 'order_commit', orderId: 'ORD-8477', actor: 'Leo Park', note: 'Evening paneer prep', createdAt: isoMinutesAgo(64) },
  { ingredientId: 'ing-dough', delta: -3, reason: 'order_commit', orderId: 'ORD-8490', actor: 'Leo Park', note: 'Wood-fired pizzas sealed', createdAt: isoMinutesAgo(48) },
  { ingredientId: 'ing-cheese', delta: -360, reason: 'order_commit', orderId: 'ORD-8490', actor: 'Leo Park', note: 'Mozzarella toppings', createdAt: isoMinutesAgo(48) },
  { ingredientId: 'ing-rice', delta: -360, reason: 'order_reserve', orderId: 'ORD-8492', actor: 'System', note: 'Held for incoming order', createdAt: isoMinutesAgo(24) },
  { ingredientId: 'ing-chicken', delta: -400, reason: 'order_reserve', orderId: 'ORD-8492', actor: 'System', note: 'Held for incoming order', createdAt: isoMinutesAgo(24) },
  { ingredientId: 'ing-bun', delta: -2, reason: 'order_commit', orderId: 'ORD-8469', actor: 'Leo Park', note: 'Rush hour burgers', createdAt: isoMinutesAgo(22) },
  { ingredientId: 'ing-dosa', delta: -540, reason: 'order_commit', orderId: 'ORD-8465', actor: 'Leo Park', note: 'Breakfast dosa rush', createdAt: isoMinutesAgo(41) },
  { ingredientId: 'ing-box', delta: -12, reason: 'order_commit', orderId: 'ORD-8481', actor: 'Leo Park', note: 'Batch dispatch boxes', createdAt: isoMinutesAgo(35) },
  { ingredientId: 'ing-rice', delta: 2000, reason: 'restock', orderId: null, actor: 'Manager Desk', note: 'Midday supplier refill', createdAt: isoMinutesAgo(110) },
];

export const buildSeedWaitLogs = () => [
  { orderId: 'ORD-8484', restaurantId: 'rest-kasturi', restaurantName: 'Kasturi Bengali Cuisine', waitMinutes: 14, arrivedAt: isoMinutesAgo(118), pickedUpAt: isoMinutesAgo(104) },
  { orderId: 'ORD-8481', restaurantId: 'rest-waffle', restaurantName: 'The Belgian Waffle Co.', waitMinutes: 4, arrivedAt: isoMinutesAgo(88), pickedUpAt: isoMinutesAgo(84) },
  { orderId: 'ORD-8477', restaurantId: 'rest-arsalan', restaurantName: 'Arsalan Royal Kitchen', waitMinutes: 11, arrivedAt: isoMinutesAgo(68), pickedUpAt: isoMinutesAgo(57) },
  { orderId: 'ORD-8469', restaurantId: 'rest-burger', restaurantName: "McDonald's Drive-Thru", waitMinutes: 6, arrivedAt: isoMinutesAgo(46), pickedUpAt: isoMinutesAgo(40) },
];

export const buildSeedSettings = () =>
  Object.entries(DEFAULT_RIDER_SETTINGS).map(([key, value]) => ({ key, value }));

let seedPromise = null;

/**
 * Idempotently populates FleetPulseDB on first browser load.
 * Safe to invoke multiple times concurrently.
 */
export const seedFleetDbIfEmpty = async (targetDb = db) => {
  if (targetDb === db && seedPromise) return seedPromise;

  const runner = (async () => {
    const ingCount = await targetDb.ingredients.count();
    if (ingCount > 0) return false;

    const nowIso = new Date().toISOString();
    await targetDb.transaction(
      'rw',
      [
        targetDb.ingredients,
        targetDb.recipes,
        targetDb.stock_ledger,
        targetDb.wait_logs,
        targetDb.settings,
      ],
      async () => {
        const again = await targetDb.ingredients.count();
        if (again > 0) return;
        await targetDb.ingredients.bulkPut(buildSeedIngredients(nowIso));
        await targetDb.recipes.bulkPut(buildSeedRecipes(RESTAURANTS));
        await targetDb.stock_ledger.bulkAdd(buildSeedLedger());
        await targetDb.wait_logs.bulkAdd(buildSeedWaitLogs());
        await targetDb.settings.bulkPut(buildSeedSettings());
      }
    );
    return true;
  })();

  if (targetDb === db) {
    seedPromise = runner.finally(() => {
      seedPromise = null;
    });
    return seedPromise;
  }
  return runner;
};

/**
 * Persists a genuine verified post-delivery customer review into Dexie IndexedDB.
 */
export const saveVerifiedReview = async (review, targetDb = db) => {
  const clean = {
    orderId: String(review.orderId || ''),
    restaurantId: String(review.restaurantId || ''),
    restaurantName: String(review.restaurantName || 'Partner Kitchen'),
    customerName: String(review.customerName || 'Verified Diner').trim(),
    dishSummary: String(review.dishSummary || '').trim(),
    foodRating: Math.min(5, Math.max(1, Number(review.foodRating) || 5)),
    deliveryRating: Math.min(5, Math.max(1, Number(review.deliveryRating) || 5)),
    comment: String(review.comment || '').trim(),
    verified: true,
    createdAt: review.createdAt || new Date().toISOString(),
  };
  const existing = clean.orderId
    ? await targetDb.reviews.where('orderId').equals(clean.orderId).first()
    : null;
  if (existing) {
    await targetDb.reviews.update(existing.id, clean);
    return { ...clean, id: existing.id };
  }
  const id = await targetDb.reviews.add(clean);
  return { ...clean, id };
};

/**
 * Saves or updates a signed-in Rider / Chef / Customer partner profile in Dexie IndexedDB.
 */
export const savePartnerProfile = async (partner, targetDb = db) => {
  const clean = {
    id: partner.id || `partner-${Date.now()}`,
    role: partner.role || 'customer',
    name: String(partner.name || '').trim(),
    email: String(partner.email || '').trim().toLowerCase(),
    phone: String(partner.phone || '').trim(),
    restaurantId: partner.restaurantId || null,
    restaurantName: partner.restaurantName ? String(partner.restaurantName).trim() : null,
    cuisine: partner.cuisine ? String(partner.cuisine).trim() : null,
    address: partner.address ? String(partner.address).trim() : null,
    vehicle: partner.vehicle ? String(partner.vehicle).trim() : null,
    zone: partner.zone ? String(partner.zone).trim() : null,
    birthday: partner.birthday ? String(partner.birthday).trim() : null,
    createdAt: partner.createdAt || new Date().toISOString(),
  };
  await targetDb.partners.put(clean);
  return clean;
};

/**
 * Idempotently stores a newly claimed one-time reward voucher for a completed task.
 */
export const saveTaskVoucher = async (voucher, targetDb = db) => {
  const existing = await targetDb.vouchers
    .where('taskId')
    .equals(voucher.taskId)
    .first();
  if (existing) return existing;
  await targetDb.vouchers.put(voucher);
  return voucher;
};

/**
 * Atomically marks a one-time voucher as used after checkout so it cannot be reused.
 */
export const redeemOneTimeVoucher = async (code, orderId, targetDb = db) => {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return null;
  return targetDb.transaction('rw', targetDb.vouchers, async () => {
    const voucher = await targetDb.vouchers.get(normalized);
    if (!voucher || voucher.used) return null;
    const updated = {
      ...voucher,
      used: true,
      usedAt: new Date().toISOString(),
      usedOrderId: orderId || null,
    };
    await targetDb.vouchers.put(updated);
    return updated;
  });
};
