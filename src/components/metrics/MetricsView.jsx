import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Gauge,
  RotateCcw,
  Star,
  Zap,
} from 'lucide-react';
import { formatDuration, formatRating } from '@/utils/formatters';
import { useConfirmTap } from '@/hooks/useConfirmTap';
import { useDashboard } from '@/hooks/useDashboard';
import { ProgressRing } from '@/components/metrics/ProgressRing';

const TONE_CLASS = {
  amber: 'text-fp-amber',
  emerald: 'text-fp-emerald',
  crimson: 'text-fp-crimson',
};

const formatShiftDuration = (shiftStartedAt, nowMs) => {
  if (!shiftStartedAt) return null;
  const startMs = new Date(shiftStartedAt).getTime();
  if (!Number.isFinite(startMs)) return null;
  const totalMins = Math.max(1, Math.floor((nowMs - startMs) / 60000));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return hrs > 0 ? `${hrs}h ${String(mins).padStart(2, '0')}m` : `${mins}m`;
};

export const MetricsView = () => {
  const { metrics, earningsSummary, shiftStartedAt, isOnline, resetDemoData } =
    useDashboard();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const resetConfirm = useConfirmTap(resetDemoData, 3000);

  useEffect(() => {
    if (!shiftStartedAt) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, [shiftStartedAt]);

  const shiftDurationText = formatShiftDuration(shiftStartedAt, nowMs);

  const kpiCards = [
    {
      id: 'rating',
      title: 'Customer Rating',
      value: `${formatRating(metrics.customerRating)}`,
      valueSuffix: '★',
      valueColor: 'text-fp-text',
      subtitle: `based on ${metrics.ratedCount} ratings today`,
      progressPct: Math.round((metrics.customerRating / 5) * 100),
      barColor: 'bg-fp-amber',
      iconColor: 'text-fp-amber',
      Icon: Star,
    },
    {
      id: 'ontime',
      title: 'On-Time Delivery',
      value: `${metrics.onTimeRate}%`,
      valueColor: 'text-fp-emerald',
      subtitle: `${metrics.onTimeCount} of ${metrics.completedCount} beat ETA`,
      progressPct: metrics.onTimeRate,
      barColor: 'bg-fp-emerald',
      iconColor: 'text-fp-emerald',
      Icon: Clock,
    },
    {
      id: 'acceptance',
      title: 'Acceptance Rate',
      value: `${metrics.acceptanceRate}%`,
      valueColor: 'text-fp-emerald',
      subtitle:
        metrics.acceptanceRate >= 80
          ? 'Peak bonus eligible'
          : `${metrics.rejectedCount} skipped today`,
      progressPct: metrics.acceptanceRate,
      barColor: 'bg-fp-emerald',
      iconColor: 'text-fp-emerald',
      Icon: CheckCircle2,
    },
    {
      id: 'duration',
      title: 'Avg Delivery Time',
      value:
        metrics.avgDeliveryMins > 0
          ? formatDuration(metrics.avgDeliveryMins)
          : '--',
      valueColor: 'text-fp-text',
      subtitle:
        metrics.avgDeliveryMins > 0 && metrics.avgDeliveryMins <= 24
          ? `${24 - metrics.avgDeliveryMins} min faster than zone avg`
          : 'Target under 24 min',
      progressPct:
        metrics.avgDeliveryMins > 0
          ? Math.max(
              20,
              Math.min(100, Math.round((24 / metrics.avgDeliveryMins) * 100))
            )
          : 0,
      barColor: 'bg-fp-crimson',
      iconColor: 'text-fp-crimson',
      Icon: Gauge,
    },
  ];

  const badgeTitle =
    metrics.completedCount >= metrics.dailyTargetOrders
      ? 'Platinum Partner'
      : metrics.customerRating >= 4.7
        ? 'Gold Partner'
        : 'Active Partner';

  const feedbackChips = metrics.feedbackSummary ?? [];

  return (
    <div className="space-y-5">
      {/* Stitch Hero Daily Shift Target Card */}
      <section
        className="flex flex-col items-center gap-5 rounded-[16px] border border-fp-hairline bg-fp-card p-5 sm:flex-row sm:gap-7 sm:p-6"
        aria-label="Daily shift target"
      >
        <ProgressRing
          value={metrics.completedCount}
          max={metrics.dailyTargetOrders}
          size={112}
          strokeWidth={10}
          colorClass={
            metrics.targetProgressPct >= 100 ? 'text-fp-emerald' : 'text-fp-crimson'
          }
          label={`${metrics.targetProgressPct}%`}
        />

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-fp-amber/35 bg-fp-amber-tint px-3 py-1 text-[12px] font-semibold text-fp-on-amber">
              <Award className="h-3.5 w-3.5 text-fp-amber" aria-hidden="true" />
              {badgeTitle}
            </span>
            {shiftDurationText ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-fp-hairline bg-fp-surface px-3 py-1 tabular-nums text-[12px] font-medium text-fp-muted">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOnline ? 'animate-live-dot bg-fp-emerald' : 'bg-fp-crimson'
                  }`}
                />
                {shiftDurationText} {isOnline ? 'online' : 'logged'}
              </span>
            ) : null}
          </div>
          <h2 className="mt-2.5 text-[22px] font-bold tracking-tight text-fp-text">
            Daily Shift Target
          </h2>
          <p className="mt-1 tabular-nums text-[13px] text-fp-muted">
            {metrics.completedCount}/{metrics.dailyTargetOrders} orders ·{' '}
            {earningsSummary.totalDistanceKm} km completed
          </p>
        </div>
      </section>

      {/* Stitch 2×2 Performance KPI Grid */}
      <section
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        aria-label="Partner KPI cards"
      >
        {kpiCards.map((card) => {
          const { Icon } = card;
          return (
            <article
              key={card.id}
              className="flex min-w-0 flex-col justify-between rounded-[16px] border border-fp-hairline bg-fp-card p-4 sm:p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-medium text-fp-muted">
                    {card.title}
                  </p>
                  <Icon className={`h-4 w-4 shrink-0 ${card.iconColor}`} aria-hidden="true" />
                </div>

                <p className={`mt-2.5 flex items-baseline gap-1.5 tabular-nums text-[28px] font-bold leading-none ${card.valueColor}`}>
                  <span>{card.value}</span>
                  {card.valueSuffix ? (
                    <span className="text-[20px] text-fp-amber">
                      {card.valueSuffix}
                    </span>
                  ) : null}
                </p>

                <p
                  className={`mt-2 text-[12px] ${
                    card.id === 'duration' && metrics.avgDeliveryMins > 0 && metrics.avgDeliveryMins <= 24
                      ? 'font-medium text-fp-emerald'
                      : 'text-fp-muted'
                  }`}
                >
                  {card.subtitle}
                </p>
              </div>

              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-fp-high">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${card.barColor}`}
                  style={{ width: `${card.progressPct}%` }}
                />
              </div>
            </article>
          );
        })}
      </section>

      {/* Live derived shift feedback summary chips */}
      <section className="space-y-3" aria-label="Recent customer feedback">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-fp-text">
            Live Shift Highlights
          </h2>
          <span className="text-[12px] font-medium text-fp-muted">
            Derived from today&apos;s trips
          </span>
        </div>

        <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
          {feedbackChips.map(({ id, label, tone }) => (
            <div
              key={id}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-fp-hairline bg-fp-card px-4 py-2 text-[12px] font-semibold text-fp-text"
            >
              <Zap
                className={`h-3.5 w-3.5 ${TONE_CLASS[tone] ?? 'text-fp-amber'}`}
                aria-hidden="true"
              />
              <span className="tabular-nums">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Guarded Shift Reset utility */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-fp-hairline bg-fp-card/60 px-4 py-3.5">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-fp-text">
            Shift Controls
          </p>
          <p className="text-[12px] text-fp-muted">
            Reset today&apos;s active orders, payouts, and metrics to start a fresh shift.
          </p>
        </div>
        <button
          type="button"
          onClick={resetConfirm.trigger}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[12px] border px-4 text-[12px] font-semibold transition-colors ${
            resetConfirm.armed
              ? 'border-fp-amber bg-fp-amber-tint text-fp-on-amber'
              : 'border-fp-hairline bg-fp-high text-fp-text hover:border-fp-crimson/45 hover:text-fp-crimson dark:hover:text-white'
          }`}
        >
          {resetConfirm.armed ? (
            <>
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>Tap again to Reset</span>
            </>
          ) : (
            <>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Shift</span>
            </>
          )}
        </button>
      </section>
    </div>
  );
};
