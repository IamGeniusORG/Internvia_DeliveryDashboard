import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createFleetDb, seedFleetDbIfEmpty } from '@/db/fleetDb';
import { RESTAURANTS } from '@/data/restaurants';
import { computeMaxServings } from '@/domain/inventory';
import {
  commitOrderStock,
  drainIngredientToZero,
  InsufficientStockError,
  releaseOrderStock,
  reserveOrderStock,
  restockIngredient,
} from '@/domain/inventoryTransactions';

describe('Auto-86 propagation & concurrent last-unit protection', () => {
  let testDb;

  beforeEach(async () => {
    testDb = createFleetDb(`TestAuto86_${Math.random().toString(36).slice(2, 9)}`);
    await seedFleetDbIfEmpty(testDb);
  });

  it('auto-86s every burger dish across the 121-dish catalog when Burger Bun drains to 0, leaving unrelated dishes live', async () => {
    const recipes = await testDb.recipes.toArray();
    const allDishes = RESTAURANTS.flatMap((r) => r.menu);
    const burgerDishIds = new Set(
      recipes.filter((r) => r.ingredientId === 'ing-bun').map((r) => r.dishId)
    );
    expect(burgerDishIds.size).toBeGreaterThanOrEqual(2);

    await drainIngredientToZero('ing-bun', 'Manager Desk', testDb);
    const ingredientsMap = new Map((await testDb.ingredients.toArray()).map((i) => [i.id, i]));

    const auto86Ids = allDishes
      .filter((d) => computeMaxServings(d.id, ingredientsMap, recipes).isAuto86)
      .map((d) => d.id);

    expect(auto86Ids.length).toBeGreaterThanOrEqual(burgerDishIds.size);
    for (const id of burgerDishIds) {
      expect(auto86Ids).toContain(id);
    }

    // Unrelated pizza/biryani/waffle dishes remain available
    const pizzaDish = allDishes.find((d) => /margherita/i.test(d.name));
    const waffleDish = allDishes.find((d) => /waffle/i.test(d.name));
    if (pizzaDish) {
      expect(computeMaxServings(pizzaDish.id, ingredientsMap, recipes).isAuto86).toBe(false);
    }
    if (waffleDish) {
      expect(computeMaxServings(waffleDish.id, ingredientsMap, recipes).isAuto86).toBe(false);
    }

    // Restocking Burger Bun clears Auto-86 automatically
    await restockIngredient('ing-bun', 10, 'Manager Desk', 'Fresh bun tray', testDb);
    const afterMap = new Map((await testDb.ingredients.toArray()).map((i) => [i.id, i]));
    for (const id of burgerDishIds) {
      expect(computeMaxServings(id, afterMap, recipes).isAuto86).toBe(false);
    }
  });

  it('prevents overselling remaining 4 Burger Buns across two competing orders', async () => {
    const bunRecipes = await testDb.recipes.where('ingredientId').equals('ing-bun').toArray();
    const burgerDishId = bunRecipes[0].dishId;

    // Order A takes 3 of the 4 seeded buns -> succeeds
    await reserveOrderStock('ORD-RACE-A', [{ dishId: burgerDishId, quantity: 3 }], 'Checkout A', testDb);
    const midBun = await testDb.ingredients.get('ing-bun');
    expect(midBun.onHandQty - midBun.reservedQty).toBe(1);

    // Order B tries to take 2 -> throws InsufficientStockError leaving Order A intact
    await expect(
      reserveOrderStock('ORD-RACE-B', [{ dishId: burgerDishId, quantity: 2 }], 'Checkout B', testDb)
    ).rejects.toThrow(InsufficientStockError);

    const afterBun = await testDb.ingredients.get('ing-bun');
    expect(afterBun.reservedQty).toBe(3);
    expect(await testDb.stock_reservations.where('orderId').equals('ORD-RACE-B').count()).toBe(0);

    // Cancel Order A -> restores all 4 available buns
    await releaseOrderStock('ORD-RACE-A', 'Cancelled', 'Customer', testDb);
    const restoredBun = await testDb.ingredients.get('ing-bun');
    expect(restoredBun.reservedQty).toBe(0);
    expect(restoredBun.onHandQty).toBe(4);
  });

  it('writes balanced append-only ledger entries across reserve -> commit and prevents double commit', async () => {
    const bunRecipes = await testDb.recipes.where('ingredientId').equals('ing-bun').toArray();
    const burgerDishId = bunRecipes[0].dishId;

    await reserveOrderStock('ORD-BAL-1', [{ dishId: burgerDishId, quantity: 2 }], 'Checkout', testDb);
    await commitOrderStock('ORD-BAL-1', 'Leo Park', testDb);
    // Second commit must be a no-op
    const secondCommit = await commitOrderStock('ORD-BAL-1', 'Leo Park', testDb);
    expect(secondCommit.committed).toBe(0);

    const bun = await testDb.ingredients.get('ing-bun');
    expect(bun.onHandQty).toBe(2);
    expect(bun.reservedQty).toBe(0);

    const orderLedger = await testDb.stock_ledger
      .where('orderId')
      .equals('ORD-BAL-1')
      .filter((r) => r.ingredientId === 'ing-bun')
      .toArray();
    expect(orderLedger.map((r) => [r.reason, r.delta])).toEqual([
      ['order_reserve', -2],
      ['order_commit', -2],
    ]);
  });
});
