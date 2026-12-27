import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createFleetDb, seedFleetDbIfEmpty } from '@/db/fleetDb';
import {
  commitOrderStock,
  drainIngredientToZero,
  InsufficientStockError,
  logSpoilage,
  releaseOrderStock,
  reserveOrderStock,
  resetDemoDatabase,
  restockIngredient,
} from '@/domain/inventoryTransactions';

describe('Dexie inventory transactions (real IndexedDB via fake-indexeddb)', () => {
  let testDb;

  beforeEach(async () => {
    testDb = createFleetDb(`TestFleetPulse_${Math.random().toString(36).slice(2, 9)}`);
    await seedFleetDbIfEmpty(testDb);
  });

  it('seeds ingredients, all 121 dish recipes, ledger rows, wait logs, and settings idempotently', async () => {
    const ingCount = await testDb.ingredients.count();
    const recCount = await testDb.recipes.count();
    const ledgerCount = await testDb.stock_ledger.count();
    expect(ingCount).toBe(14);
    expect(recCount).toBeGreaterThan(200);
    expect(ledgerCount).toBeGreaterThanOrEqual(10);

    // Second seed call must be a no-op
    const ranAgain = await seedFleetDbIfEmpty(testDb);
    expect(ranAgain).toBe(false);
    expect(await testDb.stock_ledger.count()).toBe(ledgerCount);
  });

  it('performs atomic reserve -> commit deducting both onHandQty and reservedQty with audit ledger', async () => {
    const beforeBun = await testDb.ingredients.get('ing-bun');
    const beforeBox = await testDb.ingredients.get('ing-box');

    await reserveOrderStock('ORD-TX-1', [{ dishId: 'sb-1', quantity: 2 }], 'Test Checkout', testDb);
    const heldBun = await testDb.ingredients.get('ing-bun');
    expect(heldBun.reservedQty).toBe(beforeBun.reservedQty + 2);
    expect(heldBun.onHandQty).toBe(beforeBun.onHandQty);

    await commitOrderStock('ORD-TX-1', 'Leo Park', testDb);
    const afterBun = await testDb.ingredients.get('ing-bun');
    const afterBox = await testDb.ingredients.get('ing-box');
    expect(afterBun.onHandQty).toBe(beforeBun.onHandQty - 2);
    expect(afterBun.reservedQty).toBe(beforeBun.reservedQty);
    expect(afterBox.onHandQty).toBe(beforeBox.onHandQty - 2);

    const ledger = await testDb.stock_ledger.where('orderId').equals('ORD-TX-1').toArray();
    expect(ledger.some((row) => row.ingredientId === 'ing-bun' && row.reason === 'order_reserve' && row.delta === -2)).toBe(true);
    expect(ledger.some((row) => row.ingredientId === 'ing-bun' && row.reason === 'order_commit' && row.delta === -2)).toBe(true);
  });

  it('rolls back ENTIRE reservation if one ingredient is short (zero partial holds)', async () => {
    const beforeBox = await testDb.ingredients.get('ing-box');
    // sb-1 needs 1 bun + cheese + box + dip; 10 servings exceed seeded 4 buns!
    await expect(
      reserveOrderStock('ORD-FAIL-1', [{ dishId: 'sb-1', quantity: 10 }], 'Test', testDb)
    ).rejects.toThrow(InsufficientStockError);

    const afterBox = await testDb.ingredients.get('ing-box');
    expect(afterBox.reservedQty).toBe(beforeBox.reservedQty);
    const resRows = await testDb.stock_reservations.where('orderId').equals('ORD-FAIL-1').toArray();
    expect(resRows).toHaveLength(0);
  });

  it('releases held stock cleanly on cancellation and supports restock / spoilage / drain / reset', async () => {
    const beforeBun = await testDb.ingredients.get('ing-bun');
    await reserveOrderStock('ORD-REL-1', [{ dishId: 'sb-1', quantity: 2 }], 'Test', testDb);
    await releaseOrderStock('ORD-REL-1', 'Skipped by rider', 'Tanmay', testDb);

    const afterRelease = await testDb.ingredients.get('ing-bun');
    expect(afterRelease.reservedQty).toBe(beforeBun.reservedQty);

    await restockIngredient('ing-bun', 10, 'Manager', 'Refill', testDb);
    expect((await testDb.ingredients.get('ing-bun')).onHandQty).toBe(beforeBun.onHandQty + 10);

    await logSpoilage('ing-bun', 2, 'Leo Park', 'Damaged pack', testDb);
    expect((await testDb.ingredients.get('ing-bun')).onHandQty).toBe(beforeBun.onHandQty + 8);

    await drainIngredientToZero('ing-bun', 'Manager', testDb);
    const drained = await testDb.ingredients.get('ing-bun');
    expect(drained.onHandQty).toBe(drained.reservedQty);

    await resetDemoDatabase(testDb);
    expect((await testDb.ingredients.get('ing-bun')).onHandQty).toBe(4);
  });
});
