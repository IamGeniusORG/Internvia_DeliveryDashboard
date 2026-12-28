import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Check, Radio, RotateCcw, Share2, Store, Wifi, WifiOff } from 'lucide-react';
import { APP_MODES } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { useConfirmTap } from '@/hooks/useConfirmTap';
import { LocationTrigger } from '@/components/ui/LocationTrigger';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { OutboxDrawer } from '@/components/orders/OutboxDrawer';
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
    riderSettings,
    outboxOps,
    queuedOutboxCount,
    toggleSimulateOffline,
    syncOutboxNow,
    triggerSimulatedConflict,
    clearResolvedOutbox,
  } = useDashboard();

  const [outboxOpen, setOutboxOpen] = useState(false);
  const resetConfirm = useConfirmTap(resetDemoData, 3000);

  const bonusLabel = earningsSummary.nextTier
    ? `${earningsSummary.ordersToNextTier} more for ${formatCurrency(earningsSummary.nextTier.bonus)} bonus`
    : 'All tiers unlocked';
  const bonusTarget = earningsSummary.nextTier?.minOrders ?? earningsSummary.maxTierOrders;
  const bonusPct = Math.min(
    100,
    Math.round((earningsSummary.completedCount / (bonusTarget || 1)) * 100)
  );

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-fp-hairline bg-fp-surface/95 backdrop-blur-md">
      {/* Desktop telemetry header matching Stitch orders_desktop */}
      <div className="flex w-full items-center justify-between gap-2 px-3.5 py-2 sm:gap-3 sm:px-6 sm:py-3 lg:px-8 xl:px-10">
        <div className="flex min-w-0 items-center gap-3">
          {/* Mobile FleetPulse brand */}
          <div className="flex items-center gap-2 md:hidden">
            <span
              className="h-3 w-3 shrink-0 rounded-full bg-fp-crimson shadow-[0_0_8px_rgba(226,55,68,0.65)]"
              aria-hidden="true"
            />
            <span className="truncate text-[16px] font-bold tracking-tight text-fp-text">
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

          {/* Quick jump to FleetPulse Partner Restaurants & Full/Part-Time Shift selector */}
          <button
            type="button"
            onClick={() => setAppMode(APP_MODES.FLEETPULSE_HUB)}
            title="Switch assigned restaurant or Full-Time / Part-Time shift"
            className="hidden min-h-[36px] items-center gap-1.5 rounded-full border border-fp-emerald/40 bg-fp-emerald-tint px-3 text-[11px] font-bold text-fp-on-emerald hover:bg-fp-emerald/25 lg:inline-flex"
          >
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kitchen &amp; Shift</span>
          </button>

          {/* Zone location pill + Live Browser Storage badge (desktop) */}
          <div className="hidden lg:inline-flex">
            <LocationTrigger variant="cockpit" />
          </div>
          <span
            title="Real-time order updates enabled"
            className="hidden items-center gap-1.5 rounded-full border border-fp-emerald/35 bg-fp-emerald-tint px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-fp-on-emerald xl:inline-flex"
          >
            <span className="h-1.5 w-1.5 animate-live-dot rounded-full bg-fp-emerald" />
            Live
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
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
            onClick={() => setOutboxOpen(true)}
            title="Offline-First Outbox & Network Simulator"
            aria-label="Open offline outbox"
            className={`relative inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold transition-colors active:scale-[0.97] ${
              riderSettings.simulateOffline
                ? 'border-fp-amber/55 bg-fp-amber-tint text-fp-on-amber'
                : 'border-fp-hairline bg-fp-card text-fp-muted hover:border-fp-emerald/45 hover:text-fp-emerald'
            }`}
          >
            {riderSettings.simulateOffline ? (
              <WifiOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Wifi className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {riderSettings.simulateOffline ? 'Offline' : 'Net'}
            </span>
            {queuedOutboxCount > 0 ? (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-fp-amber px-1 tabular-nums text-[10px] font-extrabold text-slate-950">
                {queuedOutboxCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setAutoDispatch((prev) => !prev)}
            aria-pressed={autoDispatch}
            title="Toggle real-time incoming order stream"
            aria-label="Toggle live order feed"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-[0.97] ${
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

          <ThemeToggle variant="cockpit" />

          <button
            type="button"
            onClick={openShareCard}
            aria-label="Share project card"
            title="Share project card"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-card text-fp-muted transition-colors hover:border-fp-crimson/50 hover:text-fp-text active:scale-[0.97]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={resetConfirm.trigger}
            aria-label={resetConfirm.armed ? 'Tap again to confirm reset' : 'Reset shift data'}
            title={resetConfirm.armed ? 'Tap again to confirm reset' : 'Reset shift data'}
            className={`inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border transition-colors active:scale-[0.97] ${
              resetConfirm.armed
                ? 'border-fp-amber/60 bg-fp-amber-tint px-2.5 text-[11px] font-bold text-fp-on-amber'
                : 'w-10 border-fp-hairline bg-fp-card text-fp-muted hover:text-fp-text'
            }`}
          >
            {resetConfirm.armed ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset?</span>
              </>
            ) : (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile portal switcher row (< 640px) — compact, single-line labels */}
      <div className="border-t border-fp-hairline/70 px-3.5 py-1.5 sm:hidden">
        <nav
          aria-label="Switch portal mobile"
          className="grid grid-cols-3 rounded-full border border-fp-hairline bg-fp-card p-0.5"
        >
          {ROLE_SWITCHER.map(({ id, short }) => {
            const isCurrent = appMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAppMode(id)}
                className={`min-h-[36px] whitespace-nowrap rounded-full text-[12px] font-semibold transition-colors ${
                  isCurrent ? 'bg-fp-crimson text-white' : 'text-fp-muted'
                }`}
              >
                {short}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile secondary bar: Zone + Online toggle */}
      <div className="flex items-center justify-between gap-2 border-t border-fp-hairline/70 px-3.5 py-1.5 md:hidden">
        <LocationTrigger variant="cockpit" />

        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          onClick={toggleOnline}
          className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-full border px-3 text-[12px] font-semibold transition-colors active:scale-[0.97] ${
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

      <AnimatePresence>
        {outboxOpen ? (
          <OutboxDrawer
            simulateOffline={Boolean(riderSettings.simulateOffline)}
            outboxOps={outboxOps}
            onToggleOffline={toggleSimulateOffline}
            onSyncNow={syncOutboxNow}
            onSimulateConflict={triggerSimulatedConflict}
            onClearResolved={clearResolvedOutbox}
            onClose={() => setOutboxOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </header>
  );
};
