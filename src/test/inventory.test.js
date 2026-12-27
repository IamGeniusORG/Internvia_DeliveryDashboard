import { describe, expect, it } from 'vitest';
import {
  computeBurnRateEta,
  computeMaxServings,
  getOrderStockRisk,
} from '@/domain/inventory';

describe('inventory domain engine', () => {
  const recipes = [
    { dishId: 'burger-1', ingredientId: 'ing-bun', qtyPerServing: 1 },
    { dishId: 'burger-1', ingredientId: 'ing-cheese', qtyPerServing: 40 },
    { dishId: 'burger-2', ingredientId: 'ing-bun', qtyPerServing: 2 },
    { dishId: 'fries-1', ingredientId: 'ing-potato', qtyPerServing: 150 },
    { dishId: 'zero-rule', ingredientId: 'ing-bun', qtyPerServing: 0 },
  ];

  it('computes max servings and triggers Auto-86 when limiting ingredient drops below serving qty', () => {
    const ingredients = new Map([
      ['ing-bun', { id: 'ing-bun', name: 'Burger Bun', unit: 'pcs', onHandQty: 1, reservedQty: 0 }],
      ['ing-cheese', { id: 'ing-cheese', name: 'Mozzarella', unit: 'g', onHandQty: 400, reservedQty: 0 }],
      ['ing-potato', { id: 'ing-potato', name: 'Potato', unit: 'g', onHandQty: 900, reservedQty: 0 }],
    ]);

    expect(computeMaxServings('burger-1', ingredients, recipes).maxServings).toBe(1);
    expect(computeMaxServings('burger-1', ingredients, recipes).isAuto86).toBe(false);

    // Double burger requires 2 buns -> Auto-86'd automatically while single burger & fries stay live!
    const doubleRes = computeMaxServings('burger-2', ingredients, recipes);
    expect(doubleRes.isAuto86).toBe(true);
    expect(doubleRes.missingIngredients).toEqual(['Burger Bun']);

    // Zero qtyPerServing rules are skipped cleanly
    expect(computeMaxServings('zero-rule', ingredients, recipes).maxServings).toBe(Infinity);
  });

  it('returns null burn-rate ETA when recent consumption is zero (no Infinity/NaN)', () => {
    const nowMs = Date.now();
    expect(computeBurnRateEta('ing-bun', [], 10, 120, nowMs)).toBeNull();
    expect(
      computeBurnRateEta(
        'ing-bun',
        [{ ingredientId: 'ing-bun', reason: 'restock', delta: 50, createdAt: new Date(nowMs - 10000).toISOString() }],
        10,
        120,
        nowMs
      )
    ).toBeNull();
  });

  it('computes accurate burn-rate stockout ETA from trailing negative deltas', () => {
    const nowMs = Date.now();
    const ledger = [
      { ingredientId: 'ing-bun', reason: 'order_commit', delta: -6, createdAt: new Date(nowMs - 30 * 60000).toISOString() },
      { ingredientId: 'ing-bun', reason: 'order_reserve', delta: -2, createdAt: new Date(nowMs - 10 * 60000).toISOString() },
      // Old entry outside 120m window ignored
      { ingredientId: 'ing-bun', reason: 'order_commit', delta: -100, createdAt: new Date(nowMs - 240 * 60000).toISOString() },
    ];
    // 8 consumed in 120 min = 4/hr. 4 available -> 60 min left.
    const eta = computeBurnRateEta('ing-bun', ledger, 4, 120, nowMs);
    expect(eta.hourlyBurn).toBe(4);
    expect(eta.minutesToStockout).toBe(60);
    expect(eta.label).toBe('~1h 0m left');
  });

  it('flags low and depleted ingredient risks across an order', () => {
    const ingredients = new Map([
      ['ing-bun', { id: 'ing-bun', name: 'Burger Bun', unit: 'pcs', onHandQty: 3, reservedQty: 2, reorderThreshold: 8 }],
      ['ing-cheese', { id: 'ing-cheese', name: 'Mozzarella', unit: 'g', onHandQty: 500, reservedQty: 0, reorderThreshold: 100 }],
    ]);
    const risk = getOrderStockRisk([{ dishId: 'burger-2', quantity: 1 }], ingredients, recipes);
    expect(risk.level).toBe('high');
    expect(risk.outIngredients).toEqual(['Burger Bun']);
  });
});
