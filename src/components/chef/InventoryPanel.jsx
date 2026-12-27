import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  PackageCheck,
  PackageMinus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  computeBurnRateEta,
  getAffectedDishesByIngredient,
  getAvailableQty,
} from '@/domain/inventory';
import { formatTime } from '@/utils/formatters';
import { useConfirmTap } from '@/hooks/useConfirmTap';

const LEDGER_FILTERS = [
  { id: 'all', label: 'All Events' },
  { id: 'order_reserve', label: 'Reserves' },
  { id: 'order_commit', label: 'Commits' },
  { id: 'cancel_release', label: 'Releases' },
  { id: 'restock', label: 'Restocks' },
  { id: 'spoilage', label: 'Spoilage' },
];

const REASON_META = {
  order_reserve: { label: 'Reserve', badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
  order_commit: { label: 'Commit', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  cancel_release: { label: 'Release', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  restock: { label: 'Restock', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  spoilage: { label: 'Spoilage', badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
};

const DrainButton = ({ ingredient, onDrain }) => {
  const { armed, trigger } = useConfirmTap(() => onDrain(ingredient.id));
  const available = getAvailableQty(ingredient);
  return (
    <button
      type="button"
      disabled={available <= 0}
      onClick={trigger}
      title="Drain available stock to 0 to test Auto-86 propagation live"
      className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[36px] ${
        armed
          ? 'border-rose-500 bg-rose-600 text-white'
          : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20'
      }`}
    >
      <Trash2 className="h-3 w-3" aria-hidden="true" />
      <span>{armed ? 'Confirm 0' : 'Drain'}</span>
    </button>
  );
};

export const InventoryPanel = ({
  ingredientsList = [],
  ingredientsMap,
  recipesList = [],
  stockLedger = [],
  restaurants = [],
  onRestock,
  onLogSpoilage,
  onDrainToZero,
  onResetDemo,
}) => {
  const [ledgerFilter, setLedgerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const resetGuard = useConfirmTap(onResetDemo);

  const dishCatalog = useMemo(() => {
    const out = [];
    for (const rest of restaurants) {
      for (const dish of rest.menu ?? []) {
        out.push({ ...dish, restaurantName: rest.name });
      }
    }
    return out;
  }, [restaurants]);

  const enrichedIngredients = useMemo(() => {
    return [...ingredientsList]
      .map((ing) => {
        const available = getAvailableQty(ing);
        const reserved = Math.max(0, Number(ing.reservedQty || 0));
        const onHand = Math.max(0, Number(ing.onHandQty || 0));
        const threshold = Math.max(1, Number(ing.reorderThreshold || 1));
        const eta = computeBurnRateEta(ing.id, stockLedger, available, 120);
        const affectedDishes = getAffectedDishesByIngredient(ing.id, recipesList, dishCatalog);
        const health =
          available <= 0 ? 'out' : available <= threshold ? 'low' : 'ok';
        const capacity = Math.max(onHand, threshold * 2.5, 1);
        const availPct = Math.min(100, Math.round((available / capacity) * 100));
        const resPct = Math.min(100 - availPct, Math.round((reserved / capacity) * 100));
        return {
          ...ing,
          available,
          reserved,
          onHand,
          threshold,
          eta,
          affectedDishes,
          health,
          availPct,
          resPct,
        };
      })
      .sort((a, b) => {
        const rank = { out: 0, low: 1, ok: 2 };
        return rank[a.health] - rank[b.health] || a.name.localeCompare(b.name);
      });
  }, [ingredientsList, stockLedger, recipesList, dishCatalog]);

  const visibleIngredients = useMemo(() => {
    if (statusFilter === 'attention') {
      return enrichedIngredients.filter((ing) => ing.health !== 'ok');
    }
    return enrichedIngredients;
  }, [enrichedIngredients, statusFilter]);

  const stats = useMemo(() => {
    const lowCount = enrichedIngredients.filter((i) => i.health === 'low').length;
    const outCount = enrichedIngredients.filter((i) => i.health === 'out').length;
    const auto86Count = dishCatalog.filter((d) => d.isAuto86).length;
    const heldCount = enrichedIngredients.reduce((s, i) => s + (i.reserved > 0 ? 1 : 0), 0);
    return { lowCount, outCount, auto86Count, heldCount };
  }, [enrichedIngredients, dishCatalog]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'all') return stockLedger;
    return stockLedger.filter((entry) => entry.reason === ledgerFilter);
  }, [stockLedger, ledgerFilter]);

  return (
    <div className="space-y-5">
      {/* Summary Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-fp-hairline bg-fp-card p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-fp-text sm:text-xl">
            Recipe Inventory &amp; Auto-86 Ledger
          </h2>
          <p className="mt-0.5 text-xs text-fp-muted">
            Backed by transactional IndexedDB (Dexie.js). Drain an ingredient to{' '}
            <span className="font-semibold text-rose-500 dark:text-rose-400">0</span> to watch dependent dishes flip to Auto-86 across{' '}
            <strong className="text-fp-text">crave</strong> immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={resetGuard.trigger}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
            resetGuard.armed
              ? 'border-amber-500 bg-amber-500 text-slate-950'
              : 'border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{resetGuard.armed ? 'Tap again to Reset DB' : 'Reset Demo Data'}</span>
        </button>
      </div>

      {/* 4 Compact Stat Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-fp-hairline bg-fp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-fp-muted">
            Out / Low Stock
          </p>
          <p className="mt-1.5 tabular-nums text-3xl font-black text-amber-600 dark:text-amber-400">
            {stats.outCount + stats.lowCount}
          </p>
          <p className="mt-0.5 text-[11px] text-fp-muted">
            {stats.outCount} depleted · {stats.lowCount} low
          </p>
        </div>
        <div className="rounded-2xl border border-rose-300/70 bg-rose-50/70 p-4 dark:border-rose-500/30 dark:bg-rose-500/10">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            Auto-86&apos;d Dishes
          </p>
          <p className="mt-1.5 tabular-nums text-3xl font-black text-rose-600 dark:text-rose-400">
            {stats.auto86Count}
          </p>
          <p className="mt-0.5 text-[11px] text-rose-700/80 dark:text-rose-200/80">
            Blocked live on crave
          </p>
        </div>
        <div className="rounded-2xl border border-fp-hairline bg-fp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-fp-muted">
            Active Holds
          </p>
          <p className="mt-1.5 tabular-nums text-3xl font-black text-sky-600 dark:text-sky-400">
            {stats.heldCount}
          </p>
          <p className="mt-0.5 text-[11px] text-fp-muted">
            Ingredients reserved
          </p>
        </div>
        <div className="rounded-2xl border border-fp-hairline bg-fp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-fp-muted">
            Ledger Rows
          </p>
          <p className="mt-1.5 tabular-nums text-3xl font-black text-fp-text">
            {stockLedger.length}
          </p>
          <p className="mt-0.5 text-[11px] text-fp-muted">
            Append-only audit trail
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-fp-hairline bg-fp-card p-1">
          {[
            { id: 'all', label: `All Ingredients (${enrichedIngredients.length})` },
            {
              id: 'attention',
              label: `Low / Out (${stats.outCount + stats.lowCount})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-bold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-fp-muted hover:text-fp-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ingredient Cards Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {visibleIngredients.map((ing) => {
          const restockStep = ing.unit === 'pcs' ? 10 : 1000;
          const spoilStep = ing.unit === 'pcs' ? 1 : 100;
          return (
            <article
              key={ing.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                ing.health === 'out'
                  ? 'border-rose-400/60 bg-rose-50/40 dark:border-rose-500/40 dark:bg-rose-500/[0.06]'
                  : ing.health === 'low'
                    ? 'border-amber-400/60 bg-amber-50/40 dark:border-amber-500/35 dark:bg-amber-500/[0.06]'
                    : 'border-fp-hairline bg-fp-card'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-fp-text">
                      {ing.name}
                    </h3>
                    <p className="mt-0.5 tabular-nums text-[11px] text-fp-muted">
                      On Hand: <strong className="text-fp-text">{ing.onHand}{ing.unit}</strong> · Held:{' '}
                      <strong className="text-sky-600 dark:text-sky-400">{ing.reserved}{ing.unit}</strong>
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      ing.health === 'out'
                        ? 'border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300'
                        : ing.health === 'low'
                          ? 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                          : 'border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                    }`}
                  >
                    {ing.health === 'out' ? (
                      <AlertTriangle className="h-3 w-3" />
                    ) : ing.health === 'low' ? (
                      <Flame className="h-3 w-3" />
                    ) : (
                      <PackageCheck className="h-3 w-3" />
                    )}
                    {ing.health === 'out' ? 'Out' : ing.health === 'low' ? 'Low' : 'Healthy'}
                  </span>
                </div>

                {/* Available / Reserved Bar */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="tabular-nums font-bold text-fp-text">
                      {ing.available}{ing.unit} available
                    </span>
                    <span className="tabular-nums text-fp-muted">
                      {ing.eta ? (
                        <span
                          className={
                            ing.eta.minutesToStockout <= 45
                              ? 'font-semibold text-rose-500 dark:text-rose-400'
                              : 'font-semibold text-amber-600 dark:text-amber-400'
                          }
                        >
                          {ing.eta.label}
                          {ing.eta.hourlyBurn > 0 ? ` (${ing.eta.hourlyBurn}${ing.unit}/hr)` : ''}
                        </span>
                      ) : (
                        'Stable pace'
                      )}
                    </span>
                  </div>
                  <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div
                      className={`h-full transition-all duration-300 ${
                        ing.health === 'out'
                          ? 'bg-rose-500'
                          : ing.health === 'low'
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${ing.availPct}%` }}
                    />
                    <div
                      className="h-full bg-sky-400 transition-all duration-300"
                      style={{ width: `${ing.resPct}%` }}
                    />
                  </div>
                  <p className="mt-1 tabular-nums text-[10px] text-fp-muted">
                    Reorder alert at ≤ {ing.threshold}{ing.unit}
                  </p>
                </div>

                {/* Affected Dishes Chips */}
                {ing.affectedDishes.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-1">
                    {ing.affectedDishes.slice(0, 3).map((dish) => (
                      <span
                        key={dish.id}
                        className={`max-w-[140px] truncate rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                          ing.health === 'out'
                            ? 'border-rose-300 bg-rose-100/80 text-rose-700 line-through dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                            : 'border-fp-hairline bg-fp-surface text-fp-muted'
                        }`}
                      >
                        {dish.name}
                      </span>
                    ))}
                    {ing.affectedDishes.length > 3 ? (
                      <span className="rounded-md bg-fp-surface px-1.5 py-0.5 tabular-nums text-[10px] font-semibold text-fp-muted">
                        +{ing.affectedDishes.length - 3} more
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-fp-hairline pt-3">
                <button
                  type="button"
                  onClick={() => onRestock(ing.id, restockStep)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 sm:min-h-[36px]"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>+{restockStep}{ing.unit}</span>
                </button>
                <button
                  type="button"
                  disabled={ing.available <= 0}
                  onClick={() => onLogSpoilage(ing.id, spoilStep)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-lg border border-fp-hairline bg-fp-surface px-2.5 text-[11px] font-bold text-fp-muted hover:text-fp-text disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[36px]"
                >
                  <PackageMinus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>-{spoilStep}</span>
                </button>
                <DrainButton ingredient={ing} onDrain={onDrainToZero} />
              </div>
            </article>
          );
        })}
      </div>

      {/* Append-Only Stock Ledger Audit Feed */}
      <section className="rounded-2xl border border-fp-hairline bg-fp-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Archive className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-fp-text sm:text-lg">
              Immutable Stock Ledger
            </h3>
          </div>
          <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto">
            {LEDGER_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLedgerFilter(f.id)}
                className={`min-h-[38px] shrink-0 rounded-lg border px-3 text-[11px] font-bold transition-colors sm:min-h-[32px] sm:px-2.5 ${
                  ledgerFilter === f.id
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 max-h-80 overflow-y-auto divide-y divide-fp-hairline">
          {filteredLedger.length === 0 ? (
            <p className="py-8 text-center text-xs text-fp-muted">
              No ledger entries match this filter yet.
            </p>
          ) : (
            filteredLedger.map((entry) => {
              const ing = ingredientsMap?.get(entry.ingredientId);
              const meta = REASON_META[entry.reason] ?? {
                label: entry.reason,
                badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
              };
              const isPositive = Number(entry.delta) > 0;
              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${meta.badge}`}
                    >
                      {meta.label}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-fp-text">
                        {ing?.name ?? entry.ingredientId}
                        {entry.orderId ? (
                          <span className="ml-1.5 tabular-nums font-normal text-fp-muted">
                            · {entry.orderId}
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-[11px] text-fp-muted">
                        {entry.note} · {entry.actor}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-0.5 tabular-nums font-extrabold ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isPositive ? (
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isPositive ? `+${entry.delta}` : entry.delta}
                      {ing?.unit ?? ''}
                    </span>
                    <span className="tabular-nums text-[10px] text-fp-muted">
                      {formatTime(entry.createdAt)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
