import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Flame,
  Fuel,
  Home,
  PackageOpen,
  PauseCircle,
  SlidersHorizontal,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import {
  classifyQueueGroup,
  getPendingCountdownSecs,
  getRiderById,
  getRoleProfile,
  isCashPayment,
  ORDER_STAGES,
  PENDING_ACCEPT_WINDOW_SECS,
  STAGE_LABELS,
  TEAM_ROLES,
} from '@/shared/orderWorkflow';
import { computeTrueProfit } from '@/domain/profit';
import { computeWaitRisk } from '@/domain/waitRisk';
import { getOrderStockRisk } from '@/domain/inventory';
import { getZoneById } from '@/domain/zones';
import { getOrderPayout } from '@/utils/calculations';
import { APP_MODES } from '@/utils/constants';
import { getOrderThumbnail } from '@/utils/orderMedia';
import {
  formatCurrency,
  formatDistance,
  formatTime,
} from '@/utils/formatters';
import { useDashboard } from '@/hooks/useDashboard';
import { EmptyState } from '@/components/ui/EmptyState';
import { OrderInspector } from '@/components/orders/OrderInspector';
import { RiderSettingsModal } from '@/components/orders/RiderSettingsModal';
import { ZoneHeatmapModal } from '@/components/orders/ZoneHeatmapModal';

const STAGE_PROGRESS = {
  [ORDER_STAGES.PLACED]: 1,
  [ORDER_STAGES.CONFIRMED]: 1,
  [ORDER_STAGES.PACKED]: 2,
  [ORDER_STAGES.ASSIGNED]: 2,
  [ORDER_STAGES.PICKED_UP]: 3,
  [ORDER_STAGES.DELIVERED]: 4,
  [ORDER_STAGES.CANCELLED]: 0,
};

const formatCountdown = (secs) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

const VERDICT_BADGE = {
  accept: {
    label: 'Accept',
    className: 'border-fp-emerald/40 bg-fp-emerald-tint text-fp-on-emerald',
  },
  borderline: {
    label: 'Borderline',
    className: 'border-fp-amber/40 bg-fp-amber-tint text-fp-on-amber',
  },
  skip: {
    label: 'Skip',
    className: 'border-fp-crimson/45 bg-fp-crimson-tint text-fp-on-crimson-tint',
  },
};

const QueueCard = ({
  order,
  profitInfo,
  waitRisk,
  isSelected,
  isNeedsYou,
  nowMs,
  onClick,
}) => {
  const stage = order.stage ?? ORDER_STAGES.PLACED;
  const isUrgent = stage === ORDER_STAGES.PLACED || isNeedsYou;
  const filledCount = STAGE_PROGRESS[stage] ?? 1;
  const thumb = getOrderThumbnail(order.restaurantName);
  const accentColor = isNeedsYou
    ? 'bg-fp-crimson'
    : stage === ORDER_STAGES.PLACED
      ? 'bg-fp-amber'
      : 'bg-fp-emerald';
  const isCod = isCashPayment(order);
  const rider = getRiderById(order.assignedRiderId);
  const verdictMeta = profitInfo ? VERDICT_BADGE[profitInfo.verdict] ?? VERDICT_BADGE.borderline : null;
  const secsLeft =
    stage === ORDER_STAGES.PLACED
      ? getPendingCountdownSecs(order.createdAt, nowMs, PENDING_ACCEPT_WINDOW_SECS)
      : 0;
  const ringCircumference = 113;
  const ringOffset = Math.round(
    ringCircumference * (1 - secsLeft / PENDING_ACCEPT_WINDOW_SECS)
  );

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex w-full min-w-0 flex-col overflow-hidden rounded-[16px] border p-3.5 pl-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fp-crimson ${
        isSelected
          ? 'border-fp-crimson/55 bg-fp-crimson-tint/60 dark:bg-[#171A25]'
          : 'border-fp-hairline bg-fp-card hover:border-fp-outline/70'
      }`}
    >
      {/* 4px left status bar */}
      <span
        className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${accentColor}`}
        aria-hidden="true"
      />

      {/* Top row: stage pill badge + payment tag + telemetry */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isUrgent
                ? 'bg-fp-amber-tint text-fp-on-amber'
                : 'bg-fp-emerald-tint text-fp-on-emerald'
            }`}
          >
            {STAGE_LABELS[stage] ?? order.status}
          </span>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
              isCod
                ? 'border border-fp-amber/35 bg-fp-amber-tint/70 text-fp-on-amber'
                : 'border border-fp-emerald/25 bg-fp-emerald-tint/50 text-fp-on-emerald'
            }`}
          >
            {isCod ? 'Cash' : 'Paid'}
          </span>
        </div>
        <span className="truncate tabular-nums text-[11px] font-medium text-fp-muted">
          {formatDistance(order.distanceKm)} · {order.estimatedMins}m
        </span>
      </div>

      {/* Middle row: thumbnail + title + payout or live countdown ring */}
      <div className="mt-3 flex items-center gap-3">
        <img
          src={thumb}
          alt={order.restaurantName}
          onError={(event) => {
            event.currentTarget.src = '/images/dish-biryani.jpg';
          }}
          className="h-12 w-12 shrink-0 rounded-[12px] object-cover ring-1 ring-fp-hairline"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-bold text-fp-text">
            {order.restaurantName}
          </h3>
          <p className="truncate tabular-nums text-[12px] text-fp-muted">
            #{order.id} · {order.customerName}
            {rider ? ` · ${rider.name.split(' ')[0]}` : ''}
          </p>
        </div>

        {stage === ORDER_STAGES.PLACED ? (
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
            <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90" aria-hidden="true">
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="#2B1E08"
                strokeWidth="3"
              />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="3"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
                className="transition-[stroke-dashoffset] duration-700"
              />
            </svg>
            <span className="absolute tabular-nums text-[10px] font-bold text-fp-on-amber">
              {formatCountdown(secsLeft)}
            </span>
          </div>
        ) : (
          <span className="shrink-0 tabular-nums text-[16px] font-bold text-fp-text">
            {formatCurrency(getOrderPayout(order))}
          </span>
        )}
      </div>

      {/* Decision Engine Strip: Net True Profit, ₹/hr, Verdict & Wait Risk */}
      {profitInfo && verdictMeta ? (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-fp-hairline/80 bg-fp-surface/80 px-2.5 py-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="tabular-nums text-[12px] font-extrabold text-fp-emerald">
              {formatCurrency(Math.round(profitInfo.netProfit))} net
            </span>
            <span className="tabular-nums text-[10px] font-medium text-fp-muted">
              ₹{profitInfo.hourlyRate}/hr · {formatCurrency(Math.round(profitInfo.fuelCost))} fuel
            </span>
            {profitInfo.headingHome ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-fp-emerald-tint px-1.5 py-0.5 text-[9px] font-bold text-fp-on-emerald">
                <Home className="h-2.5 w-2.5" aria-hidden="true" />
                Homeward
              </span>
            ) : profitInfo.deadEndPenalty ? (
              <span className="rounded-full bg-fp-crimson-tint px-1.5 py-0.5 text-[9px] font-bold text-fp-on-crimson-tint">
                Dead-End
              </span>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {waitRisk ? (
              <span
                title={waitRisk.reason}
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 tabular-nums text-[9px] font-bold ${
                  waitRisk.level === 'jammed'
                    ? 'bg-fp-crimson-tint text-fp-on-crimson-tint'
                    : waitRisk.level === 'busy'
                      ? 'bg-fp-amber-tint text-fp-on-amber'
                      : 'bg-fp-high text-fp-muted'
                }`}
              >
                <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                ~{waitRisk.estWaitMinutes}m
              </span>
            ) : null}
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${verdictMeta.className}`}
            >
              {verdictMeta.label}
            </span>
          </div>
        </div>
      ) : null}

      {/* Bottom full-width 4-segment slim progress bar */}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((seg) => (
          <span
            key={seg}
            className={`h-1 rounded-full ${
              seg <= filledCount ? accentColor : 'bg-fp-high'
            }`}
          />
        ))}
      </div>
    </button>
  );
};

export const OrdersView = () => {
  const {
    orders,
    isOnline,
    earningsSummary,
    cashHeld,
    codFloatStatus,
    riderSettings,
    updateRiderSettings,
    demandZones,
    moveRiderToZone,
    ingredientsMap,
    recipesList,
    activeStaffRole,
    activeRiderId,
    setActiveStaffRole,
    setAppMode,
    executeWorkflowMove,
    markArrivedAtPickup,
    updateOrderContact,
    toggleOnline,
    resetDemoData,
  } = useDashboard();

  const [queueTab, setQueueTab] = useState('live');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [heatmapOpen, setHeatmapOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const roleProfile = getRoleProfile(activeStaffRole);
  const returnZone = getZoneById(riderSettings.returnZoneId);

  const activeUnpackedTickets = useMemo(
    () =>
      orders.filter(
        (o) => o.stage === ORDER_STAGES.PLACED || o.stage === ORDER_STAGES.CONFIRMED
      ).length,
    [orders]
  );

  // Live True Profit & Kitchen Wait Risk map computed once per settings/queue update
  const orderInsightsMap = useMemo(() => {
    const map = new Map();
    for (const order of orders) {
      const items = (order.lineItems ?? []).map((li) => ({
        dishId: li.dishId ?? li.id,
        quantity: li.quantity ?? 1,
      }));
      const stockRisk = getOrderStockRisk(items, ingredientsMap, recipesList);
      const waitRisk = computeWaitRisk(
        activeUnpackedTickets,
        Math.max(10, (order.estimatedMins ?? 22) - 8),
        stockRisk
      );
      const profitInfo = computeTrueProfit(
        {
          ...order,
          predictedWaitMinutes: waitRisk.estWaitMinutes,
        },
        riderSettings
      );
      map.set(order.id, { profitInfo, waitRisk, stockRisk });
    }
    return map;
  }, [orders, ingredientsMap, recipesList, activeUnpackedTickets, riderSettings]);

  // Live 1s timer only while unconfirmed orders are waiting
  const hasPlacedOrders = useMemo(
    () => orders.some((o) => (o.stage ?? ORDER_STAGES.PLACED) === ORDER_STAGES.PLACED),
    [orders]
  );
  useEffect(() => {
    if (!hasPlacedOrders) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasPlacedOrders]);

  // Compute Needs You counts for every role badge in the team strip
  const roleBadges = useMemo(() => {
    const map = {};
    for (const role of TEAM_ROLES) {
      map[role.id] = orders.filter(
        (order) => classifyQueueGroup(order, role.id, activeRiderId) === 'needs_you'
      ).length;
    }
    return map;
  }, [orders, activeRiderId]);

  // Ember 3-group queue for the active role (Needs You oldest-first!)
  const { needsYouOrders, waitingOrders, completedOrders } = useMemo(() => {
    const needsYou = [];
    const waiting = [];
    const completed = [];
    for (const order of orders) {
      const grp = classifyQueueGroup(order, activeStaffRole, activeRiderId);
      if (grp === 'needs_you') needsYou.push(order);
      else if (grp === 'waiting') waiting.push(order);
      else completed.push(order);
    }
    needsYou.sort(
      (a, b) => new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime()
    );
    completed.sort(
      (a, b) => new Date(b.deliveredAt ?? 0).getTime() - new Date(a.deliveredAt ?? 0).getTime()
    );
    return {
      needsYouOrders: needsYou,
      waitingOrders: waiting,
      completedOrders: completed,
    };
  }, [orders, activeStaffRole, activeRiderId]);

  const liveQueue = useMemo(
    () => [...needsYouOrders, ...waitingOrders],
    [needsYouOrders, waitingOrders]
  );

  const selectedOrder = useMemo(() => {
    const match = orders.find((order) => order.id === selectedOrderId);
    if (match && queueTab === 'completed') return match;
    if (
      match &&
      match.stage !== ORDER_STAGES.DELIVERED &&
      match.stage !== ORDER_STAGES.CANCELLED
    ) {
      return match;
    }
    if (queueTab === 'live' && liveQueue.length > 0) return liveQueue[0];
    if (queueTab === 'completed' && completedOrders.length > 0) {
      return completedOrders[0];
    }
    return match ?? liveQueue[0] ?? completedOrders[0] ?? null;
  }, [orders, selectedOrderId, queueTab, liveQueue, completedOrders]);

  useEffect(() => {
    if (selectedOrder && !selectedOrderId) {
      setSelectedOrderId(selectedOrder.id);
    }
  }, [selectedOrder, selectedOrderId]);

  useEffect(() => {
    if (!mobileSheetOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape') setMobileSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileSheetOpen]);

  const handleSelectOrder = (orderId) => {
    setSelectedOrderId(orderId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  };

  const bonusTarget = earningsSummary.nextTier?.minOrders ?? earningsSummary.maxTierOrders;
  const bonusPct = Math.min(
    100,
    Math.round((earningsSummary.completedCount / (bonusTarget || 1)) * 100)
  );

  return (
    <div className="space-y-4">
      {/* Live Ember Team Role Switcher Strip (walk one order across all 5 hands!) */}
      <section
        aria-label="Team workflow role switcher"
        className="rounded-[16px] border border-fp-hairline bg-fp-card p-3 sm:p-3.5"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-fp-muted">
            <Users className="h-3.5 w-3.5 text-fp-crimson" aria-hidden="true" />
            <span>Working as:</span>
            <span className="text-fp-text">{roleProfile.person}</span>
            <span className="text-fp-muted">({roleProfile.label})</span>
          </p>
          <p className="hidden text-[11px] text-fp-muted sm:block">
            {roleProfile.desc}
          </p>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
          {TEAM_ROLES.map((role) => {
            const active = activeStaffRole === role.id;
            const count = roleBadges[role.id] ?? 0;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => {
                  setActiveStaffRole(role.id);
                  setQueueTab('live');
                }}
                className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border px-3.5 text-[12px] font-semibold transition-all active:scale-[0.97] ${
                  active
                    ? 'border-fp-crimson bg-fp-crimson text-white shadow-sm'
                    : 'border-fp-hairline bg-fp-surface text-fp-muted hover:border-fp-outline hover:text-fp-text'
                }`}
              >
                <span>{role.shortLabel}</span>
                {count > 0 ? (
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 tabular-nums text-[10px] font-bold ${
                      active
                        ? 'bg-white text-fp-crimson'
                        : 'bg-fp-amber-tint text-fp-on-amber'
                    }`}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Decision Controls Bar: Bike Settings, Return-Zone Bias & COD Float Guard */}
      <section
        aria-label="Rider decision controls"
        className="flex flex-wrap items-center justify-between gap-2.5 rounded-[16px] border border-fp-hairline bg-fp-card px-3.5 py-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-fp-hairline bg-fp-surface px-3 text-[12px] font-semibold text-fp-text transition-colors hover:border-fp-crimson/50 active:scale-[0.97]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-fp-crimson" aria-hidden="true" />
            <span className="tabular-nums">
              {riderSettings.mileageKmpl} km/L · ₹{riderSettings.fuelPricePerLiter}/L
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateRiderSettings({
                returnZoneBiasEnabled: !riderSettings.returnZoneBiasEnabled,
              })
            }
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors active:scale-[0.97] ${
              riderSettings.returnZoneBiasEnabled
                ? 'border-fp-emerald/45 bg-fp-emerald-tint text-fp-on-emerald'
                : 'border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text'
            }`}
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {riderSettings.returnZoneBiasEnabled
                ? `Heading Home: ${returnZone.label}`
                : 'Heading Home: Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setHeatmapOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-fp-hairline bg-fp-surface px-3 text-[12px] font-semibold text-fp-text transition-colors hover:border-fp-emerald/50 hover:text-fp-emerald active:scale-[0.97]"
          >
            <Flame className="h-3.5 w-3.5 text-fp-emerald" aria-hidden="true" />
            <span>Where to Park</span>
          </button>

          <span className="hidden items-center gap-1 rounded-full bg-fp-surface px-2.5 py-1 tabular-nums text-[11px] font-medium text-fp-muted md:inline-flex">
            <Fuel className="h-3 w-3 text-fp-amber" aria-hidden="true" />
            Target ₹{riderSettings.targetHourlyRate}/hr
          </span>
        </div>

        <div className="flex min-w-[170px] flex-1 items-center gap-2 sm:flex-initial">
          <Wallet
            className={`h-4 w-4 shrink-0 ${
              codFloatStatus.exceedsCap
                ? 'text-fp-crimson'
                : codFloatStatus.nearCap
                  ? 'text-fp-amber'
                  : 'text-fp-emerald'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 sm:w-44">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-fp-muted">COD Float</span>
              <span className="tabular-nums text-fp-text">
                {formatCurrency(cashHeld)} / {formatCurrency(riderSettings.dailyDepositCap)}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-fp-high">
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
          </div>
        </div>
      </section>

      {/* Compact Payout & Bonus hero card (mobile / tablet where header pill is hidden) */}
      <section className="rounded-[16px] border border-fp-crimson/35 bg-fp-crimson-tint p-4 xl:hidden">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[12px] font-medium text-fp-on-crimson-tint/80">
              Today&apos;s Payout
            </p>
            <p className="mt-0.5 tabular-nums text-[32px] font-bold leading-none text-fp-text">
              {formatCurrency(earningsSummary.totalPayout)}
            </p>
          </div>
          <span className="rounded-full border border-fp-hairline bg-fp-card px-2.5 py-1 text-[11px] font-semibold text-fp-text">
            {needsYouOrders.length} Needs You · {completedOrders.length} Done
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] font-semibold">
          <span className="text-fp-on-crimson-tint">
            {earningsSummary.nextTier
              ? `${earningsSummary.ordersToNextTier} more for ${formatCurrency(earningsSummary.nextTier.bonus)} bonus`
              : 'All bonus tiers unlocked'}
          </span>
          <span className="tabular-nums text-fp-text">
            {earningsSummary.completedCount}/{bonusTarget} orders
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-fp-lowest/80">
          <div
            className="h-full rounded-full bg-fp-crimson transition-all duration-300"
            style={{ width: `${bonusPct}%` }}
          />
        </div>
      </section>

      {/* Offline guard banner */}
      {!isOnline && activeStaffRole === 'delivery' ? (
        <section
          className="flex flex-col gap-3 rounded-[16px] border border-fp-crimson/40 bg-fp-crimson-tint p-3.5 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <PauseCircle className="mt-0.5 h-5 w-5 shrink-0 text-fp-crimson" aria-hidden="true" />
            <div>
              <p className="text-[13px] font-bold text-fp-text">
                Shift paused — Offline
              </p>
              <p className="text-[12px] text-fp-on-crimson-tint/80">
                Starting new pickups is paused. Active deliveries stay completable.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleOnline}
            className="min-h-[40px] shrink-0 rounded-[12px] bg-fp-crimson px-4 text-[12px] font-semibold text-white hover:bg-brand-hover"
          >
            Go Online
          </button>
        </section>
      ) : null}

      {/* Split-screen Dispatch Console */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Queue Column */}
        <div className="min-w-0 space-y-3 lg:col-span-5">
          <div
            role="tablist"
            aria-label="Order queue view"
            className="sticky top-[148px] z-20 grid grid-cols-2 rounded-full border border-fp-hairline bg-fp-card/95 p-1 shadow-sm backdrop-blur-md sm:static sm:shadow-none sm:backdrop-blur-none"
          >
            {[
              { id: 'live', label: `Live Queue (${liveQueue.length})` },
              { id: 'completed', label: `Completed 24h (${completedOrders.length})` },
            ].map((tab) => {
              const active = queueTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setQueueTab(tab.id)}
                  className={`relative min-h-[42px] rounded-full text-[13px] font-semibold transition-colors ${
                    active ? 'text-white' : 'text-fp-muted hover:text-fp-text'
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="stitch-queue-tab"
                      transition={{ duration: 0.16 }}
                      className="absolute inset-0 rounded-full bg-fp-crimson"
                    />
                  ) : null}
                  <span className="relative z-10 tabular-nums">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {queueTab === 'live' ? (
            liveQueue.length === 0 ? (
              <EmptyState
                icon={PackageOpen}
                title="Live queue is clear"
                description="All shift orders are completed. Start a new shift or place a new order in crave to continue dispatching."
                actionLabel="Start New Shift"
                onAction={resetDemoData}
              />
            ) : (
              <div className="space-y-4">
                {needsYouOrders.length > 0 ? (
                  <div className="space-y-2.5">
                    <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-fp-crimson">
                      Needs You · {roleProfile.label} ({needsYouOrders.length})
                    </p>
                    {needsYouOrders.map((order) => {
                      const insights = orderInsightsMap.get(order.id);
                      return (
                        <QueueCard
                          key={order.id}
                          order={order}
                          profitInfo={insights?.profitInfo}
                          waitRisk={insights?.waitRisk}
                          isNeedsYou
                          nowMs={nowMs}
                          isSelected={selectedOrder?.id === order.id}
                          onClick={() => handleSelectOrder(order.id)}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-fp-hairline bg-fp-card/50 px-4 py-3 text-center text-[12px] text-fp-muted">
                    Nothing waiting directly on{' '}
                    <span className="font-bold text-fp-text">{roleProfile.person}</span>.
                    Switch roles above to move orders forward!
                  </div>
                )}

                {waitingOrders.length > 0 ? (
                  <div className="space-y-2.5">
                    <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-fp-muted">
                      Waiting on Others ({waitingOrders.length})
                    </p>
                    {waitingOrders.map((order) => {
                      const insights = orderInsightsMap.get(order.id);
                      return (
                        <QueueCard
                          key={order.id}
                          order={order}
                          profitInfo={insights?.profitInfo}
                          waitRisk={insights?.waitRisk}
                          isNeedsYou={false}
                          nowMs={nowMs}
                          isSelected={selectedOrder?.id === order.id}
                          onClick={() => handleSelectOrder(order.id)}
                        />
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )
          ) : completedOrders.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No completed trips yet"
              description="Complete an active order to see delivery receipts here."
            />
          ) : (
            <div className="space-y-2.5">
              {completedOrders.map((order) => {
                const isCancelled = order.stage === ORDER_STAGES.CANCELLED;
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => handleSelectOrder(order.id)}
                    className={`flex min-h-[68px] w-full min-w-0 items-center justify-between gap-3 rounded-[16px] border px-3.5 py-2.5 text-left transition-colors ${
                      selectedOrder?.id === order.id
                        ? 'border-fp-emerald/50 bg-fp-emerald-tint/60 dark:bg-[#151A22]'
                        : 'border-fp-hairline bg-fp-card hover:border-fp-outline/70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={getOrderThumbnail(order.restaurantName)}
                        alt={order.restaurantName}
                        onError={(event) => {
                          event.currentTarget.src = '/images/dish-biryani.jpg';
                        }}
                        className="h-11 w-11 shrink-0 rounded-[10px] object-cover ring-1 ring-fp-hairline"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-fp-text">
                          {order.restaurantName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-fp-muted">
                          <span className="tabular-nums">
                            {formatTime(order.deliveredAt)}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                              isCancelled
                                ? 'bg-fp-crimson-tint text-fp-on-crimson-tint'
                                : isCashPayment(order)
                                  ? 'bg-fp-amber-tint text-fp-on-amber'
                                  : 'bg-fp-high text-fp-muted'
                            }`}
                          >
                            {isCancelled
                              ? 'Cancelled'
                              : isCashPayment(order)
                                ? 'Cash Paid'
                                : 'Paid'}
                          </span>
                          {order.rating ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-fp-emerald-tint px-1.5 py-0.5 tabular-nums text-[10px] font-bold text-fp-on-emerald">
                              {order.rating.toFixed(1)}
                              <Star className="h-2.5 w-2.5 fill-fp-on-emerald" />
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 tabular-nums text-[15px] font-bold text-fp-text">
                      {isCancelled ? '—' : formatCurrency(getOrderPayout(order))}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sticky Route Inspector (Desktop) */}
        <div className="hidden lg:sticky lg:top-24 lg:col-span-7 lg:block">
          <OrderInspector
            order={selectedOrder}
            allOrders={orders}
            profitInfo={selectedOrder ? orderInsightsMap.get(selectedOrder.id)?.profitInfo : null}
            waitRisk={selectedOrder ? orderInsightsMap.get(selectedOrder.id)?.waitRisk : null}
            ingredientsMap={ingredientsMap}
            recipesList={recipesList}
            cashHeld={cashHeld}
            dailyDepositCap={riderSettings.dailyDepositCap}
            activeRole={activeStaffRole}
            activeRiderId={activeRiderId}
            isOnline={isOnline}
            onMarkArrived={markArrivedAtPickup}
            onOpenInventory={() => setAppMode(APP_MODES.CHEF)}
            onExecuteMove={executeWorkflowMove}
            onUpdateContact={updateOrderContact}
          />
        </div>
      </div>

      {/* Mobile Slide-Up Bottom Sheet Inspector (< 1024px) */}
      <AnimatePresence>
        {mobileSheetOpen && selectedOrder ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setMobileSheetOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-sm lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Trip details"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="safe-bottom-lg max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-[20px] bg-fp-surface p-3"
            >
              <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-fp-outline" />
              <OrderInspector
                order={selectedOrder}
                allOrders={orders}
                profitInfo={orderInsightsMap.get(selectedOrder.id)?.profitInfo}
                waitRisk={orderInsightsMap.get(selectedOrder.id)?.waitRisk}
                ingredientsMap={ingredientsMap}
                recipesList={recipesList}
                cashHeld={cashHeld}
                dailyDepositCap={riderSettings.dailyDepositCap}
                activeRole={activeStaffRole}
                activeRiderId={activeRiderId}
                isOnline={isOnline}
                onMarkArrived={markArrivedAtPickup}
                onOpenInventory={() => {
                  setMobileSheetOpen(false);
                  setAppMode(APP_MODES.CHEF);
                }}
                onExecuteMove={executeWorkflowMove}
                onUpdateContact={updateOrderContact}
                onClose={() => setMobileSheetOpen(false)}
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Bike & Profit Engine Settings Sheet */}
      <AnimatePresence>
        {settingsOpen ? (
          <RiderSettingsModal
            settings={riderSettings}
            onSave={updateRiderSettings}
            onClose={() => setSettingsOpen(false)}
          />
        ) : null}
      </AnimatePresence>

      {/* Where to Park Next Demand-to-Rider Heatmap */}
      <AnimatePresence>
        {heatmapOpen ? (
          <ZoneHeatmapModal
            zones={demandZones}
            currentZoneId={riderSettings.currentZoneId}
            onSelectParkZone={moveRiderToZone}
            onClose={() => setHeatmapOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
};
