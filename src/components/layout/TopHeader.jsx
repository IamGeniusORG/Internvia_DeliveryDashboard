import { MapPin, Radio, RotateCcw, Share2 } from 'lucide-react';
import { APP_MODES, PARTNER_PROFILE } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { useDashboard } from '@/hooks/useDashboard';

const ROLE_SWITCHER = [
  { id: APP_MODES.STOREFRONT, label: 'crave', short: 'crave' },
  { id: APP_MODES.CHEF, label: 'Chef Studio', short: 'Chef' },
  { id: APP_MODES.PARTNER, label: 'Rider', short: 'Rider' },
];

export const TopHeader = () => {
  const {
    appMode,
    setAppMode,
    isOnline,
    toggleOnline,
    earningsSummary,
    resetDemoData,
    autoDispatch,
    setAutoDispatch,
    openShareCard,
  } = useDashboard();

  const bonusLabel = earningsSummary.nextTier
    ? `${earningsSummary.ordersToNextTier} more for ${formatCurrency(earningsSummary.nextTier.bonus)} bonus`
    : 'All tiers unlocked';
  const bonusTarget = earningsSummary.nextTier?.minOrders ?? earningsSummary.maxTierOrders;
  const bonusPct = Math.min(
    100,
    Math.round((earningsSummary.completedCount / (bonusTarget || 1)) * 100)
  );

  return (
    <header className="sticky top-0 z-30 border-b border-fp-hairline bg-fp-surface/90 backdrop-blur-md">
      {/* Desktop telemetry header matching Stitch orders_desktop */}
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {/* Mobile FleetPulse brand */}
          <div className="flex items-center gap-2 md:hidden">
            <span
              className="h-3 w-3 shrink-0 rounded-full bg-fp-crimson shadow-[0_0_8px_rgba(226,55,68,0.65)]"
              aria-hidden="true"
            />
            <span className="text-[16px] font-bold tracking-tight text-fp-text">
              FleetPulse
            </span>
          </div>

          {/* 3-way segmented role switcher capsule (crave | Chef Studio | Rider) */}
          <nav
            aria-label="Switch portal"
            className="hidden items-center rounded-full border border-fp-hairline bg-fp-card p-1 sm:flex"
          >
            {ROLE_SWITCHER.map(({ id, label }) => {
              const isCurrent = appMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAppMode(id)}
                  className={`inline-flex min-h-[30px] items-center rounded-full px-3 text-[12px] font-semibold transition-all duration-150 ${
                    isCurrent
                      ? 'bg-fp-crimson text-white shadow-sm'
                      : 'text-fp-muted hover:text-fp-text'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone location pill + Live Browser Storage badge (desktop) */}
          <span className="hidden items-center gap-1.5 rounded-full border border-fp-hairline bg-fp-card px-3 py-1.5 text-[12px] font-semibold text-fp-text lg:inline-flex">
            <MapPin className="h-3.5 w-3.5 text-fp-crimson" aria-hidden="true" />
            <span>{PARTNER_PROFILE.zone.replace(' & ', ' · ')}</span>
          </span>
          <span
            title="Live cross-tab sync via browser localStorage + BroadcastChannel"
            className="hidden items-center gap-1.5 rounded-full border border-fp-emerald/35 bg-fp-emerald-tint px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-fp-on-emerald xl:inline-flex"
          >
            <span className="h-1.5 w-1.5 animate-live-dot rounded-full bg-fp-emerald" />
            Live · Local
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Compact mobile switcher */}
          <nav
            aria-label="Switch portal mobile"
            className="flex items-center rounded-full border border-fp-hairline bg-fp-card p-0.5 sm:hidden"
          >
            {ROLE_SWITCHER.map(({ id, short }) => {
              const isCurrent = appMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAppMode(id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    isCurrent ? 'bg-fp-crimson text-white' : 'text-fp-muted'
                  }`}
                >
                  {short}
                </button>
              );
            })}
          </nav>

          {/* Signature Stitch crimson-tinted Payout & Peak Bonus telemetry capsule (desktop) */}
          <div className="hidden items-center gap-4 rounded-xl border border-fp-crimson/35 bg-fp-crimson-tint px-4 py-2 xl:flex">
            <div className="flex items-baseline gap-2 whitespace-nowrap">
              <span className="text-[11px] font-medium text-fp-on-crimson-tint/80">
                Today&apos;s Payout
              </span>
              <span className="tabular-nums text-[16px] font-bold text-fp-text">
                {formatCurrency(earningsSummary.totalPayout)}
              </span>
            </div>
            <div className="flex w-48 flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="truncate text-fp-on-crimson-tint">
                  {bonusLabel}
                </span>
                <span className="ml-2 shrink-0 tabular-nums text-fp-text">
                  {earningsSummary.completedCount}/{bonusTarget}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-fp-lowest/80">
                <div
                  className="h-full rounded-full bg-fp-crimson transition-all duration-300"
                  style={{ width: `${bonusPct}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAutoDispatch((prev) => !prev)}
            aria-pressed={autoDispatch}
            title="Toggle real-time incoming order stream"
            aria-label="Toggle live order feed"
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              autoDispatch
                ? 'border-fp-emerald/40 bg-fp-emerald-tint text-fp-on-emerald'
                : 'border-fp-hairline bg-fp-card text-fp-muted hover:text-fp-text'
            }`}
          >
            <Radio
              className={`h-4 w-4 ${autoDispatch ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={openShareCard}
            aria-label="Share project card"
            title="Share project card"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-card text-fp-muted transition-colors hover:border-fp-crimson/50 hover:text-fp-text"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={resetDemoData}
            aria-label="Reset demo data"
            title="Reset demo data"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-card text-fp-muted transition-colors hover:text-fp-text"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile secondary bar: Zone + Online toggle (matches Stitch earnings/metrics mobile screens) */}
      <div className="flex items-center justify-between gap-2 border-t border-fp-hairline/70 px-4 py-2 md:hidden">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-fp-text">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-fp-crimson" aria-hidden="true" />
          <span className="truncate">{PARTNER_PROFILE.zone.replace(' & ', ' · ')}</span>
        </span>

        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          onClick={toggleOnline}
          className={`inline-flex min-h-[34px] shrink-0 items-center gap-2 rounded-full border px-3 text-[12px] font-semibold transition-colors ${
            isOnline
              ? 'border-fp-emerald/40 bg-fp-emerald-tint text-fp-on-emerald'
              : 'border-fp-crimson/40 bg-fp-crimson-tint text-fp-on-crimson-tint'
          }`}
        >
          <span>{isOnline ? 'Online' : 'Offline'}</span>
          <span
            className={`relative inline-flex h-4 w-7 rounded-full transition-colors ${
              isOnline ? 'bg-fp-emerald' : 'bg-fp-crimson/70'
            }`}
            aria-hidden="true"
          >
            <span
              className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-transform ${
                isOnline ? 'translate-x-3.5' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>
      </div>
    </header>
  );
};
