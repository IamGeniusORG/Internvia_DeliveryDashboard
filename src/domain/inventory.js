/**
 * Pure Recipe-Driven Inventory & Burn-Rate ETA engines.
 * Zero React, zero Dexie side effects — completely deterministic & unit-testable.
 */

export const getAvailableQty = (ingredient) => {
  if (!ingredient) return 0;
  return Math.max(0, Number(ingredient.onHandQty || 0) - Number(ingredient.reservedQty || 0));
};

/**
 * Computes maximum orderable servings for a dish given live ingredients & BOM recipes.
 * Returns { maxServings, limitingIngredient, isAuto86, missingIngredients }.
 */
export const computeMaxServings = (dishId, ingredientsMap, recipes = []) => {
  const dishRecipes = recipes.filter(
    (entry) => entry.dishId === dishId && Number(entry.qtyPerServing) > 0
  );
  if (dishRecipes.length === 0) {
    return {
      maxServings: Infinity,
      limitingIngredient: null,
      isAuto86: false,
      missingIngredients: [],
    };
  }

  let minServings = Infinity;
  let limitingIngredient = null;
  const missingIngredients = [];

  for (const row of dishRecipes) {
    const ing =
      ingredientsMap instanceof Map
        ? ingredientsMap.get(row.ingredientId)
        : ingredientsMap?.[row.ingredientId];
    if (!ing) continue;

    const available = getAvailableQty(ing);
    const servings = Math.floor(available / Number(row.qtyPerServing));
    if (servings < minServings) {
      minServings = servings;
      limitingIngredient = {
        id: ing.id,
        name: ing.name,
        available,
        unit: ing.unit,
        neededPerServing: Number(row.qtyPerServing),
      };
    }
    if (servings <= 0) {
      missingIngredients.push(ing.name);
    }
  }

  return {
    maxServings: Number.isFinite(minServings) ? Math.max(0, minServings) : Infinity,
    limitingIngredient,
    isAuto86: minServings <= 0,
    missingIngredients,
  };
};

/**
 * Computes estimated minutes until stockout using negative ledger consumption
 * inside the trailing window (default 120 minutes).
 * Returns null when burn rate <= 0 so UI never renders Infinity or NaN.
 */
export const computeBurnRateEta = (
  ingredientId,
  ledgerRows = [],
  availableQty = 0,
  windowMinutes = 120,
  nowMs = Date.now()
) => {
  const safeAvailable = Math.max(0, Number(availableQty) || 0);
  if (safeAvailable === 0) {
    return {
      hourlyBurn: 0,
      minutesToStockout: 0,
      label: 'Out of stock',
    };
  }

  const safeWindow = Math.max(1, Number(windowMinutes) || 120);
  const cutoffMs = nowMs - safeWindow * 60 * 1000;

  let totalConsumed = 0;
  for (const entry of ledgerRows) {
    if (entry.ingredientId !== ingredientId) continue;
    if (entry.reason !== 'order_commit' && entry.reason !== 'order_reserve') continue;
    const delta = Number(entry.delta) || 0;
    if (delta >= 0) continue;
    const ts = new Date(entry.createdAt).getTime();
    if (!Number.isFinite(ts) || ts < cutoffMs) continue;
    totalConsumed += Math.abs(delta);
  }

  if (totalConsumed <= 0) return null;

  const hourlyBurn = Number(((totalConsumed / safeWindow) * 60).toFixed(1));
  if (hourlyBurn <= 0) return null;

  const minutesToStockout = Math.max(1, Math.round((safeAvailable / hourlyBurn) * 60));
  const hours = Math.floor(minutesToStockout / 60);
  const mins = minutesToStockout % 60;
  const label =
    hours >= 1
      ? `~${hours}h ${mins}m left`
      : `~${minutesToStockout} min left`;

  return {
    hourlyBurn,
    minutesToStockout,
    label,
  };
};

/**
 * Computes required ingredient quantities across an order's line items.
 * Returns Map<ingredientId, totalQty>.
 */
export const aggregateOrderIngredientNeeds = (orderItems = [], recipes = []) => {
  const needs = new Map();
  for (const item of orderItems) {
    const qty = Math.max(0, Number(item?.quantity) || 0);
    if (qty <= 0 || !item?.dishId) continue;
    const matched = recipes.filter(
      (r) => r.dishId === item.dishId && Number(r.qtyPerServing) > 0
    );
    for (const row of matched) {
      const add = Number(row.qtyPerServing) * qty;
      needs.set(row.ingredientId, (needs.get(row.ingredientId) ?? 0) + add);
    }
  }
  return needs;
};

/**
 * Flags low-stock or depleted ingredients affecting an order (feeds FleetPulse Wait Risk).
 */
export const getOrderStockRisk = (orderItems = [], ingredientsMap, recipes = []) => {
  const needs = aggregateOrderIngredientNeeds(orderItems, recipes);
  const lowIngredients = [];
  const outIngredients = [];

  for (const [ingredientId, needed] of needs.entries()) {
    const ing =
      ingredientsMap instanceof Map
        ? ingredientsMap.get(ingredientId)
        : ingredientsMap?.[ingredientId];
    if (!ing) continue;
    const available = getAvailableQty(ing);
    if (available < needed || available <= 0) {
      outIngredients.push(ing.name);
    } else if (available <= Number(ing.reorderThreshold || 0)) {
      lowIngredients.push(ing.name);
    }
  }

  const level =
    outIngredients.length > 0 ? 'high' : lowIngredients.length > 0 ? 'low' : 'none';
  const reason =
    outIngredients.length > 0
      ? `Out of ${outIngredients[0]}`
      : lowIngredients.length > 0
        ? `Low stock: ${lowIngredients[0]}`
        : null;

  return {
    level,
    lowIngredients,
    outIngredients,
    reason,
  };
};

/**
 * Lists all dish IDs & names affected by a given ingredient (for Chef Studio Auto-86 preview).
 */
export const getAffectedDishesByIngredient = (ingredientId, recipes = [], dishCatalog = []) => {
  const dishIds = new Set(
    recipes.filter((r) => r.ingredientId === ingredientId).map((r) => r.dishId)
  );
  return dishCatalog.filter((dish) => dishIds.has(dish.id));
};
