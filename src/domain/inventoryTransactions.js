import {
  db as defaultDb,
  buildSeedIngredients,
  buildSeedLedger,
  buildSeedRecipes,
  buildSeedSettings,
  buildSeedWaitLogs,
} from '@/db/fleetDb';
import { aggregateOrderIngredientNeeds, getAvailableQty } from '@/domain/inventory';
import { RESTAURANTS } from '@/data/restaurants';

/**
 * Transactional Dexie.js inventory operations:
 *  - Reserve (checkout) -> Commit (packed / picked up) -> Release (cancel / skip)
 *  - Restock / Log Spoilage / Drain to 0 (Auto-86 testing)
 *  - Full Demo Reset
 *
 * All functions accept an optional `targetDb` parameter for clean isolated Vitest testing.
 */

export const InsufficientStockError = class extends Error {
  constructor(ingredientName, available, needed, unit) {
    super(
      `Insufficient ${ingredientName}: ${available}${unit} available, ${needed}${unit} needed.`
    );
    this.name = 'InsufficientStockError';
    this.ingredientName = ingredientName;
    this.available = available;
    this.needed = needed;
    this.unit = unit;
  }
};

export const reserveOrderStock = async (
  orderId,
  orderItems = [],
  actor = 'Customer Checkout',
  targetDb = defaultDb
) => {
  if (!orderId || !Array.isArray(orderItems) || orderItems.length === 0) {
    return { reserved: [] };
  }

  return targetDb.transaction(
    'rw',
    [targetDb.ingredients, targetDb.recipes, targetDb.stock_reservations, targetDb.stock_ledger],
    async () => {
      const existing = await targetDb.stock_reservations
        .where('orderId')
        .equals(orderId)
        .toArray();
      if (existing.some((r) => r.status === 'held' || r.status === 'committed')) {
        return { reserved: existing, skippedDuplicate: true };
      }

      const recipes = await targetDb.recipes.toArray();
      const needs = aggregateOrderIngredientNeeds(orderItems, recipes);
      if (needs.size === 0) return { reserved: [] };

      const nowIso = new Date().toISOString();
      const loaded = new Map();

      // Validate EVERY ingredient across the entire order before mutating anything (atomic!)
      for (const [ingredientId, needed] of needs.entries()) {
        const ing = await targetDb.ingredients.get(ingredientId);
        if (!ing) continue;
        const available = getAvailableQty(ing);
        if (available < needed) {
          throw new InsufficientStockError(ing.name, available, needed, ing.unit);
        }
        loaded.set(ingredientId, { ing, needed });
      }

      const reservedRows = [];
      for (const [ingredientId, { ing, needed }] of loaded.entries()) {
        const resRow = {
          id: `res-${orderId}-${ingredientId}`,
          orderId,
          ingredientId,
          qty: needed,
          status: 'held',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await targetDb.ingredients.update(ingredientId, {
          reservedQty: Number(ing.reservedQty || 0) + needed,
          updatedAt: nowIso,
        });
        await targetDb.stock_reservations.put(resRow);
        await targetDb.stock_ledger.add({
          ingredientId,
          delta: -needed,
          reason: 'order_reserve',
          orderId,
          actor,
          note: `Reserved for ${orderId}`,
          createdAt: nowIso,
        });
        reservedRows.push(resRow);
      }

      return { reserved: reservedRows };
    }
  );
};

export const commitOrderStock = async (
  orderId,
  actor = 'Leo Park',
  targetDb = defaultDb
) => {
  if (!orderId) return { committed: 0 };

  return targetDb.transaction(
    'rw',
    [targetDb.ingredients, targetDb.stock_reservations, targetDb.stock_ledger],
    async () => {
      const held = await targetDb.stock_reservations
        .where('orderId')
        .equals(orderId)
        .filter((row) => row.status === 'held')
        .toArray();

      if (held.length === 0) return { committed: 0 };

      const nowIso = new Date().toISOString();
      for (const resRow of held) {
        const ing = await targetDb.ingredients.get(resRow.ingredientId);
        if (ing) {
          const nextReserved = Math.max(0, Number(ing.reservedQty || 0) - resRow.qty);
          const nextOnHand = Math.max(nextReserved, Number(ing.onHandQty || 0) - resRow.qty);
          await targetDb.ingredients.update(resRow.ingredientId, {
            onHandQty: nextOnHand,
            reservedQty: nextReserved,
            updatedAt: nowIso,
          });
        }
        await targetDb.stock_reservations.update(resRow.id, {
          status: 'committed',
          updatedAt: nowIso,
        });
        await targetDb.stock_ledger.add({
          ingredientId: resRow.ingredientId,
          delta: -resRow.qty,
          reason: 'order_commit',
          orderId,
          actor,
          note: `Committed on pack for ${orderId}`,
          createdAt: nowIso,
        });
      }

      return { committed: held.length };
    }
  );
};

export const releaseOrderStock = async (
  orderId,
  reasonNote = 'Order cancelled — stock released',
  actor = 'System',
  targetDb = defaultDb
) => {
  if (!orderId) return { released: 0 };

  return targetDb.transaction(
    'rw',
    [targetDb.ingredients, targetDb.stock_reservations, targetDb.stock_ledger],
    async () => {
      const held = await targetDb.stock_reservations
        .where('orderId')
        .equals(orderId)
        .filter((row) => row.status === 'held')
        .toArray();

      if (held.length === 0) return { released: 0 };

      const nowIso = new Date().toISOString();
      for (const resRow of held) {
        const ing = await targetDb.ingredients.get(resRow.ingredientId);
        if (ing) {
          await targetDb.ingredients.update(resRow.ingredientId, {
            reservedQty: Math.max(0, Number(ing.reservedQty || 0) - resRow.qty),
            updatedAt: nowIso,
          });
        }
        await targetDb.stock_reservations.update(resRow.id, {
          status: 'released',
          updatedAt: nowIso,
        });
        await targetDb.stock_ledger.add({
          ingredientId: resRow.ingredientId,
          delta: resRow.qty,
          reason: 'cancel_release',
          orderId,
          actor,
          note: reasonNote,
          createdAt: nowIso,
        });
      }

      return { released: held.length };
    }
  );
};

export const restockIngredient = async (
  ingredientId,
  qty,
  actor = 'Manager Desk',
  note = 'Manual restock',
  targetDb = defaultDb
) => {
  const safeQty = Math.max(0, Number(qty) || 0);
  if (safeQty <= 0) return null;

  return targetDb.transaction(
    'rw',
    [targetDb.ingredients, targetDb.stock_ledger],
    async () => {
      const ing = await targetDb.ingredients.get(ingredientId);
      if (!ing) return null;
      const nowIso = new Date().toISOString();
      const nextOnHand = Number(ing.onHandQty || 0) + safeQty;
      await targetDb.ingredients.update(ingredientId, {
        onHandQty: nextOnHand,
        updatedAt: nowIso,
      });
      await targetDb.stock_ledger.add({
        ingredientId,
        delta: safeQty,
        reason: 'restock',
        orderId: null,
        actor,
        note,
        createdAt: nowIso,
      });
      return { ...ing, onHandQty: nextOnHand, updatedAt: nowIso };
    }
  );
};

export const logSpoilage = async (
  ingredientId,
  qty,
  actor = 'Leo Park',
  note = 'Logged spoilage / trim',
  targetDb = defaultDb
) => {
  const safeQty = Math.max(0, Number(qty) || 0);
  if (safeQty <= 0) return null;

  return targetDb.transaction(
    'rw',
    [targetDb.ingredients, targetDb.stock_ledger],
    async () => {
      const ing = await targetDb.ingredients.get(ingredientId);
      if (!ing) return null;
      const minAllowed = Number(ing.reservedQty || 0);
      const nextOnHand = Math.max(minAllowed, Number(ing.onHandQty || 0) - safeQty);
      const actualDelta = nextOnHand - Number(ing.onHandQty || 0);
      if (actualDelta === 0) return ing;

      const nowIso = new Date().toISOString();
      await targetDb.ingredients.update(ingredientId, {
        onHandQty: nextOnHand,
        updatedAt: nowIso,
      });
      await targetDb.stock_ledger.add({
        ingredientId,
        delta: actualDelta,
        reason: 'spoilage',
        orderId: null,
        actor,
        note,
        createdAt: nowIso,
      });
      return { ...ing, onHandQty: nextOnHand, updatedAt: nowIso };
    }
  );
};

export const drainIngredientToZero = async (
  ingredientId,
  actor = 'Manager Desk',
  targetDb = defaultDb
) => {
  return targetDb.transaction(
    'rw',
    [targetDb.ingredients, targetDb.stock_ledger],
    async () => {
      const ing = await targetDb.ingredients.get(ingredientId);
      if (!ing) return null;
      const reserved = Number(ing.reservedQty || 0);
      const prevOnHand = Number(ing.onHandQty || 0);
      const actualDelta = reserved - prevOnHand;
      const nowIso = new Date().toISOString();
      await targetDb.ingredients.update(ingredientId, {
        onHandQty: reserved,
        updatedAt: nowIso,
      });
      if (actualDelta !== 0) {
        await targetDb.stock_ledger.add({
          ingredientId,
          delta: actualDelta,
          reason: 'spoilage',
          orderId: null,
          actor,
          note: 'Drained available stock to 0 (Auto-86 test)',
          createdAt: nowIso,
        });
      }
      return { ...ing, onHandQty: reserved, updatedAt: nowIso };
    }
  );
};

export const resetDemoDatabase = async (targetDb = defaultDb) => {
  const nowIso = new Date().toISOString();
  await targetDb.transaction(
    'rw',
    [
      targetDb.ingredients,
      targetDb.recipes,
      targetDb.stock_ledger,
      targetDb.stock_reservations,
      targetDb.outbox,
      targetDb.wait_logs,
      targetDb.settings,
    ],
    async () => {
      await Promise.all([
        targetDb.ingredients.clear(),
        targetDb.recipes.clear(),
        targetDb.stock_ledger.clear(),
        targetDb.stock_reservations.clear(),
        targetDb.outbox.clear(),
        targetDb.wait_logs.clear(),
        targetDb.settings.clear(),
      ]);
      await targetDb.ingredients.bulkPut(buildSeedIngredients(nowIso));
      await targetDb.recipes.bulkPut(buildSeedRecipes(RESTAURANTS));
      await targetDb.stock_ledger.bulkAdd(buildSeedLedger());
      await targetDb.wait_logs.bulkAdd(buildSeedWaitLogs());
      await targetDb.settings.bulkPut(buildSeedSettings());
    }
  );
};
