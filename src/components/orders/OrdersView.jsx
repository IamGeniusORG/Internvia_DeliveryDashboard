import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  PackageOpen,
  PauseCircle,
  Star,
} from 'lucide-react';
import { ORDER_STATUS } from '@/utils/constants';
import { getOrderPayout } from '@/utils/calculations';
import { getOrderThumbnail } from '@/utils/orderMedia';
import {
  formatCurrency,
  formatDistance,
  formatTime,
} from '@/utils/formatters';
import { useDashboard } from '@/hooks/useDashboard';
import { EmptyState } from '@/components/ui/EmptyState';
import { OrderInspector } from '@/components/orders/OrderInspector';

const STATUS_INDEX = {
  [ORDER_STATUS.PENDING]: 1,
  [ORDER_STATUS.ACCEPTED]: 2,
  [ORDER_STATUS.PICKED_UP]: 3,
  [ORDER_STATUS.DELIVERED]: 4,
};

const QueueCard = ({ order, isSelected, onClick }) => {
  const isPending = order.status === ORDER_STATUS.PENDING;
  const filledCount = STATUS_INDEX[order.status] ?? 1;
  const thumb = getOrderThumbnail(order.restaurantName);
  const accentColor = isPending ? 'bg-fp-amber' : 'bg-fp-emerald';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex w-full min-w-0 flex-col overflow-hidden rounded-[16px] border p-3.5 pl-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fp-crimson ${
        isSelected
          ? 'border-fp-crimson/55 bg-[#171A25]'
          : 'border-fp-hairline bg-fp-card hover:border-fp-outline/70'
      }`}
    >
      {/* 4px left status bar */}
      <span
        className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${accentColor}`}
        aria-hidden="true"
      />

      {/* Top row: uppercase pill badge + telemetry */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            isPending
              ? 'bg-fp-amber-tint text-fp-on-amber'
              : 'bg-fp-emerald-tint text-fp-on-emerald'
          }`}
        >
          {order.status}
        </span>
        <span className="truncate tabular-nums text-[11px] font-medium text-fp-muted">
          {isPending
            ? `#${order.id} · ${formatDistance(order.distanceKm)} away`
            : `${formatDistance(order.distanceKm)} · ${order.estimatedMins} min ETA`}
        </span>
      </div>

      {/* Middle row: thumbnail + title + payout or amber countdown ring */}
      <div className="mt-3 flex items-center gap-3">
        <img
          src={thumb}
          alt={order.restaurantName}
          className="h-12 w-12 shrink-0 rounded-[12px] object-cover ring-1 ring-fp-hairline"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-bold text-fp-text">
            {order.restaurantName}
          </h3>
          <p className="truncate tabular-nums text-[12px] text-fp-muted">
            {isPending
              ? `${order.itemsCount} items · ${formatCurrency(getOrderPayout(order))}`
              : `#${order.id} · ${order.itemsCount} items`}
          </p>
        </div>

        {isPending ? (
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
                strokeDasharray="113"
                strokeDashoffset="32"
                strokeLinecap="round"
                className="animate-pulse"
              />
            </svg>
            <span className="absolute tabular-nums text-[11px] font-bold text-fp-on-amber">
              0:42
            </span>
          </div>
        ) : (
          <span className="shrink-0 tabular-nums text-[16px] font-bold text-fp-text">
            {formatCurrency(getOrderPayout(order))}
          </span>
        )}
      </div>

      {/* Bottom full-width 4-segment slim progress bar */}
      <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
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
    advanceOrderStatus,
    rejectOrder,
    toggleOnline,
    resetDemoData,
  } = useDashboard();

  const [queueTab, setQueueTab] = useState('live');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const activeTrips = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status === ORDER_STATUS.PICKED_UP ||
          order.status === ORDER_STATUS.ACCEPTED
      ),
    [orders]
  );

  const pendingOrders = useMemo(
    () => orders.filter((order) => order.status === ORDER_STATUS.PENDING),
    [orders]
  );

  const completedOrders = useMemo(
    () => orders.filter((order) => order.status === ORDER_STATUS.DELIVERED),
    [orders]
  );

  const liveQueue = useMemo(
    () => [...activeTrips, ...pendingOrders],
    [activeTrips, pendingOrders]
  );

  const selectedOrder = useMemo(() => {
    const match = orders.find((order) => order.id === selectedOrderId);
    if (match && (queueTab === 'completed' || match.status !== ORDER_STATUS.DELIVERED)) {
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
            {activeTrips.length} Active · {completedOrders.length} Done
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
      {!isOnline ? (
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
                New pending requests are paused. Active trips stay open.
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

      {/* Split-screen Stitch Orders Layout (42% queue / 58% sticky route inspector) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Queue Column */}
        <div className="min-w-0 space-y-3 lg:col-span-5">
          {/* Pill Capsule Switcher: Live Queue (4) | Completed (6) */}
          <div
            role="tablist"
            aria-label="Order queue view"
            className="grid grid-cols-2 rounded-full border border-fp-hairline bg-fp-card p-1"
          >
            {[
              { id: 'live', label: `Live Queue (${liveQueue.length})` },
              { id: 'completed', label: `Completed (${completedOrders.length})` },
            ].map((tab) => {
              const active = queueTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setQueueTab(tab.id)}
                  className={`relative min-h-[38px] rounded-full text-[13px] font-semibold transition-colors ${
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
                description="All shift orders are completed. Restore the demo shift or place a live order in crave to dispatch more."
                actionLabel="Restore Live Shift"
                onAction={resetDemoData}
              />
            ) : (
              <div className="space-y-3">
                {liveQueue.map((order) => (
                  <QueueCard
                    key={order.id}
                    order={order}
                    isSelected={selectedOrder?.id === order.id}
                    onClick={() => handleSelectOrder(order.id)}
                  />
                ))}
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
              {completedOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => handleSelectOrder(order.id)}
                  className={`flex min-h-[68px] w-full min-w-0 items-center justify-between gap-3 rounded-[16px] border px-3.5 py-2.5 text-left transition-colors ${
                    selectedOrder?.id === order.id
                      ? 'border-fp-emerald/50 bg-[#151A22]'
                      : 'border-fp-hairline bg-fp-card hover:border-fp-outline/70'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={getOrderThumbnail(order.restaurantName)}
                      alt={order.restaurantName}
                      className="h-11 w-11 shrink-0 rounded-[10px] object-cover ring-1 ring-fp-hairline"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold text-fp-text">
                        {order.restaurantName}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-fp-muted">
                        <span className="tabular-nums">
                          {formatTime(order.deliveredAt)}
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
                    {formatCurrency(getOrderPayout(order))}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Sticky Route Inspector (Desktop) */}
        <div className="hidden lg:sticky lg:top-24 lg:col-span-7 lg:block">
          <OrderInspector
            order={selectedOrder}
            isOnline={isOnline}
            onAdvance={advanceOrderStatus}
            onReject={rejectOrder}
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
              className="max-h-[90vh] w-full overflow-y-auto rounded-t-[20px] bg-fp-surface p-3 pb-6"
            >
              <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-fp-outline" />
              <OrderInspector
                order={selectedOrder}
                isOnline={isOnline}
                onAdvance={advanceOrderStatus}
                onReject={(id) => {
                  rejectOrder(id);
                  setMobileSheetOpen(false);
                }}
                onClose={() => setMobileSheetOpen(false)}
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
