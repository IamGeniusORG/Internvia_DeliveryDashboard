import { useMemo } from 'react';
import {
  CheckCircle2,
  Fuel,
  Lock,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import { INCENTIVE_TIERS, ORDER_STATUS } from '@/utils/constants';
import { computeTrueProfit } from '@/domain/profit';
import { formatCurrency } from '@/utils/formatters';
import { useConfirmTap } from '@/hooks/useConfirmTap';
import { useDashboard } from '@/hooks/useDashboard';
import { EarningsChart } from '@/components/earnings/EarningsChart';
import { TripHistoryList } from '@/components/earnings/TripHistoryList';

export const EarningsView = () => {
  const {
    orders,
    earningsSummary,
    dailyChartData,
    weeklyChartData,
    cashHeld,
    codFloatStatus,
    riderSettings,
    depositCodCash,
  } = useDashboard();

  const depositConfirm = useConfirmTap(depositCodCash, 3000);

  const deliveredOrders = useMemo(
    () => orders.filter((order) => order.status === ORDER_STATUS.DELIVERED),
    [orders]
  );

  // Live Gross vs. Fuel/Wear vs. Net Take-Home across delivered orders
  const shiftProfit = useMemo(() => {
    let totalFuel = 0;
    let totalWear = 0;
    for (const order of deliveredOrders) {
      const calc = computeTrueProfit(order, riderSettings);
      totalFuel += calc.fuelCost;
      totalWear += calc.wearCost;
    }
    const fuelAndWear = Math.round(totalFuel + totalWear);
    const netTakeHome = Math.max(0, Math.round(earningsSummary.totalPayout - fuelAndWear));
    return {
      totalFuel: Math.round(totalFuel),
      totalWear: Math.round(totalWear),
      fuelAndWear,
      netTakeHome,
    };
  }, [deliveredOrders, riderSettings, earningsSummary.totalPayout]);

  const deltaPct = earningsSummary.deltaVsYesterdayPct;
  const deltaPositive = deltaPct !== null && deltaPct >= 0;

  return (
    <div className="space-y-5">
      {/* Stitch Hero Crimson-Tinted Total Earnings Card */}
      <section
        className="rounded-[16px] border border-fp-crimson/35 bg-fp-crimson-tint p-5"
        aria-label="Today's total earnings"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold text-fp-on-crimson-tint/85">
              Today&apos;s Total Earnings
            </p>
            <p className="mt-1 tabular-nums text-[36px] font-bold leading-none tracking-tight text-fp-text sm:text-[42px]">
              {formatCurrency(earningsSummary.totalPayout)}
            </p>
          </div>
          {deltaPct !== null ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 tabular-nums text-[12px] font-semibold ${
                deltaPositive
                  ? 'border-fp-emerald/30 bg-fp-emerald-tint text-fp-on-emerald'
                  : 'border-fp-amber/35 bg-fp-amber-tint text-fp-on-amber'
              }`}
              title={`Compared with yesterday's ${formatCurrency(earningsSummary.yesterdayPayout)}`}
            >
              {deltaPositive ? (
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {deltaPositive ? '+' : ''}
              {deltaPct}% vs yesterday
            </span>
          ) : null}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-fp-crimson/20 pt-4 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-fp-crimson/20">
          <div className="min-w-0 sm:pr-3">
            <p className="text-[11px] font-medium text-fp-muted">Base Fare</p>
            <p className="mt-1 tabular-nums text-[16px] font-bold text-fp-text">
              {formatCurrency(earningsSummary.baseFare)}
            </p>
          </div>
          <div className="min-w-0 sm:px-3">
            <p className="text-[11px] font-medium text-fp-muted">Tips</p>
            <p className="mt-1 tabular-nums text-[16px] font-bold text-fp-emerald">
              {formatCurrency(earningsSummary.tips)}
            </p>
          </div>
          <div className="min-w-0 sm:px-3">
            <p className="text-[11px] font-medium text-fp-muted">Incentives</p>
            <p className="mt-1 tabular-nums text-[16px] font-bold text-fp-text">
              {formatCurrency(earningsSummary.incentiveBonus)}
            </p>
          </div>
          <div className="min-w-0 sm:pl-3">
            <p className="text-[11px] font-medium text-fp-muted">
              Cash / Digital
            </p>
            <p className="mt-1 truncate tabular-nums text-[14px] font-bold text-fp-text">
              <span className="text-fp-amber">
                {formatCurrency(earningsSummary.cashCollected)}
              </span>
              <span className="mx-1 text-fp-muted">/</span>
              <span className="text-fp-emerald">
                {formatCurrency(earningsSummary.digitalCollected)}
              </span>
            </p>
            <p className="mt-0.5 tabular-nums text-[10px] text-fp-muted">
              {earningsSummary.cashOrdersCount} cash · {earningsSummary.digitalOrdersCount} digital
            </p>
          </div>
        </div>
      </section>

      {/* True Net Profit (After Fuel & Wear) + COD Float Guard Row */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-[16px] border border-fp-hairline bg-fp-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-[15px] font-bold text-fp-text">
              <Fuel className="h-4 w-4 text-fp-emerald" aria-hidden="true" />
              <span>Gross vs. Net Take-Home</span>
            </h2>
            <span className="tabular-nums text-[11px] font-medium text-fp-muted">
              {riderSettings.mileageKmpl} km/L · ₹{riderSettings.fuelPricePerLiter}/L
            </span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center sm:gap-2.5 sm:text-left">
            <div className="min-w-0 rounded-xl border border-fp-hairline bg-fp-surface p-2.5 sm:p-3">
              <p className="truncate text-[11px] font-medium text-fp-muted">Gross</p>
              <p className="mt-1 tabular-nums text-[15px] font-bold text-fp-text sm:text-[18px]">
                {formatCurrency(earningsSummary.totalPayout)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-fp-hairline bg-fp-surface p-2.5 sm:p-3">
              <p className="truncate text-[11px] font-medium text-fp-muted">Fuel &amp; Wear</p>
              <p className="mt-1 tabular-nums text-[15px] font-bold text-fp-crimson sm:text-[18px]">
                -{formatCurrency(shiftProfit.fuelAndWear)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-fp-emerald/35 bg-fp-emerald-tint/60 p-2.5 sm:p-3">
              <p className="truncate text-[11px] font-semibold text-fp-on-emerald">Net Profit</p>
              <p className="mt-1 tabular-nums text-[15px] font-extrabold text-fp-on-emerald sm:text-[18px]">
                {formatCurrency(shiftProfit.netTakeHome)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[16px] border border-fp-hairline bg-fp-card p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-[15px] font-bold text-fp-text">
                <Wallet className="h-4 w-4 text-fp-amber" aria-hidden="true" />
                <span>COD Cash Drawer</span>
              </h2>
              <span className="tabular-nums text-[12px] font-bold text-fp-text">
                {formatCurrency(cashHeld)} / {formatCurrency(riderSettings.dailyDepositCap)}
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-fp-high">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  codFloatStatus.exceedsCap
                    ? 'bg-fp-crimson'
                    : codFloatStatus.nearCap
                      ? 'bg-fp-amber'
                      : 'bg-fp-emerald'
                }`}
                style={{ width: `${codFloatStatus.pctUsed}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-fp-muted">
              {codFloatStatus.warning ||
                `${formatCurrency(codFloatStatus.remainingBefore)} headroom before daily deposit cap`}
            </p>
          </div>
          <button
            type="button"
            disabled={cashHeld <= 0}
            onClick={depositConfirm.trigger}
            className={`mt-4 min-h-[44px] w-full rounded-xl border text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              depositConfirm.armed
                ? 'border-fp-amber bg-fp-amber text-slate-950'
                : 'border-fp-hairline bg-fp-surface text-fp-text hover:border-fp-emerald/45 hover:bg-fp-emerald-tint hover:text-fp-on-emerald'
            }`}
          >
            {cashHeld <= 0
              ? 'Drawer Clear (₹0 Held)'
              : depositConfirm.armed
                ? `Tap Again to Deposit ${formatCurrency(cashHeld)}`
                : `Deposit Cash (${formatCurrency(cashHeld)})`}
          </button>
        </div>
      </section>

      {/* Daily Incentive Milestones Card */}
      <section
        className="rounded-[16px] border border-fp-hairline bg-fp-card p-5"
        aria-label="Daily incentive milestones"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-fp-text">
            Daily Incentive Milestones
          </h2>
          <span className="tabular-nums text-[12px] font-semibold text-fp-muted">
            {earningsSummary.completedCount} / {earningsSummary.maxTierOrders} orders
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-fp-high">
          <div
            className="h-full rounded-full bg-fp-emerald transition-all duration-300"
            style={{ width: `${earningsSummary.tierProgressPct}%` }}
            role="progressbar"
            aria-valuenow={earningsSummary.completedCount}
            aria-valuemin={0}
            aria-valuemax={earningsSummary.maxTierOrders}
            aria-label="Daily incentive progress"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {INCENTIVE_TIERS.map((tier) => {
            const unlocked = earningsSummary.completedCount >= tier.minOrders;
            const isNext = earningsSummary.nextTier?.id === tier.id;
            return (
              <div
                key={tier.id}
                className={`rounded-[12px] border p-3.5 transition-colors ${
                  unlocked
                    ? 'border-fp-emerald/35 bg-fp-emerald-tint/60'
                    : isNext
                      ? 'border-fp-crimson/45 bg-fp-crimson-tint/70'
                      : 'border-fp-hairline bg-fp-surface'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="tabular-nums text-[16px] font-bold text-fp-text">
                    {formatCurrency(tier.bonus)}
                  </span>
                  {unlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-fp-emerald" aria-hidden="true" />
                  ) : isNext ? (
                    <Zap className="h-4 w-4 text-fp-crimson" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4 text-fp-muted" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-1 tabular-nums text-[12px] text-fp-muted">
                  {tier.minOrders} orders
                </p>
                <p
                  className={`mt-1 text-[11px] font-semibold ${
                    unlocked
                      ? 'text-fp-emerald'
                      : isNext
                        ? 'text-fp-on-crimson-tint'
                        : 'text-fp-muted'
                  }`}
                >
                  {unlocked
                    ? 'Unlocked'
                    : isNext
                      ? `${earningsSummary.completedCount}/${tier.minOrders} active`
                      : 'Locked'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <EarningsChart
            dailyData={dailyChartData}
            weeklyData={weeklyChartData}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <TripHistoryList deliveredOrders={deliveredOrders} />
        </div>
      </div>
    </div>
  );
};
