import { useMemo } from 'react';
import { CheckCircle2, Lock, TrendingUp, Zap } from 'lucide-react';
import { INCENTIVE_TIERS, ORDER_STATUS } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { useDashboard } from '@/hooks/useDashboard';
import { EarningsChart } from '@/components/earnings/EarningsChart';
import { TripHistoryList } from '@/components/earnings/TripHistoryList';

export const EarningsView = () => {
  const { orders, earningsSummary, dailyChartData, weeklyChartData } =
    useDashboard();

  const deliveredOrders = useMemo(
    () => orders.filter((order) => order.status === ORDER_STATUS.DELIVERED),
    [orders]
  );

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
          <span className="inline-flex items-center gap-1 rounded-full border border-fp-emerald/30 bg-fp-emerald-tint px-3 py-1 tabular-nums text-[12px] font-semibold text-fp-on-emerald">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            +18% vs yesterday
          </span>
        </div>

        <div className="mt-5 grid grid-cols-3 divide-x divide-fp-crimson/20 border-t border-fp-crimson/20 pt-4">
          <div className="pr-3">
            <p className="text-[11px] font-medium text-fp-muted">Base Fare</p>
            <p className="mt-1 tabular-nums text-[16px] font-bold text-fp-text">
              {formatCurrency(earningsSummary.baseFare)}
            </p>
          </div>
          <div className="px-3">
            <p className="text-[11px] font-medium text-fp-muted">Tips</p>
            <p className="mt-1 tabular-nums text-[16px] font-bold text-fp-emerald">
              {formatCurrency(earningsSummary.tips)}
            </p>
          </div>
          <div className="pl-3">
            <p className="text-[11px] font-medium text-fp-muted">Incentives</p>
            <p className="mt-1 tabular-nums text-[16px] font-bold text-fp-text">
              {formatCurrency(earningsSummary.incentiveBonus)}
            </p>
          </div>
        </div>
      </section>

      {/* Stitch Daily Incentive Milestones Card */}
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
