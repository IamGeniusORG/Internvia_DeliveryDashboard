import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Bike,
  CheckCircle2,
  ChevronUp,
  Clock,
  Phone,
  Star,
  X,
} from 'lucide-react';
import { saveVerifiedReview } from '@/db/fleetDb';
import { APP_MODES } from '@/utils/constants';
import {
  computeOrderEtaMins,
  CUSTOMER_TRACKING_STEPS,
  getRiderById,
  ORDER_STAGES,
  STAGE_LABELS,
  stageToCustomerStepIndex,
} from '@/shared/orderWorkflow';
import { formatCurrency } from '@/utils/formatters';
import { OrderTimeline } from '@/components/orders/OrderTimeline';

const formatElapsed = (createdAt, nowMs) => {
  const start = new Date(createdAt).getTime();
  if (Number.isNaN(start)) return '0:00';
  const secs = Math.max(0, Math.floor((nowMs - start) / 1000));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
};

const TIP_AMOUNTS = [0, 20, 30, 50];

export const LiveOrderTracker = ({
  trackedOrders,
  onRateOrder,
  onOpenPartner,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pendingTips, setPendingTips] = useState({});
  const [foodRatings, setFoodRatings] = useState({});
  const [reviewComments, setReviewComments] = useState({});
  const [submittedReviews, setSubmittedReviews] = useState({});

  const latestOrder = trackedOrders[0];
  const hasActiveOrder = trackedOrders.some(
    (order) =>
      order.stage !== ORDER_STAGES.DELIVERED &&
      order.stage !== ORDER_STAGES.CANCELLED
  );

  useEffect(() => {
    if (!hasActiveOrder) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasActiveOrder]);

  if (!latestOrder) return null;

  const latestStage = latestOrder.stage ?? ORDER_STAGES.PLACED;
  const latestDone =
    latestStage === ORDER_STAGES.DELIVERED ||
    latestStage === ORDER_STAGES.CANCELLED;

  return (
    <>
      {/* Floating compact real-time pill bar */}
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="fixed bottom-5 left-4 right-20 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-left text-white shadow-2xl ring-1 ring-white/10 transition-transform hover:scale-[1.01] sm:left-6 sm:right-auto sm:w-96"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
              {latestStage === ORDER_STAGES.DELIVERED ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Bike className="h-5 w-5 animate-pulse" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold">
                {latestOrder.id} · {STAGE_LABELS[latestStage] ?? latestOrder.status}
              </p>
              <p className="truncate text-[11px] text-slate-300">
                {latestOrder.restaurantName}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs font-bold text-emerald-400">
            {!latestDone ? (
              <span className="tabular-nums">
                {formatElapsed(latestOrder.createdAt, nowMs)}
              </span>
            ) : (
              <span>{latestStage === ORDER_STAGES.DELIVERED ? 'Rate & Tip' : 'Closed'}</span>
            )}
            <ChevronUp className="h-4 w-4 text-slate-400" />
          </div>
        </button>
      ) : null}

      {/* Expandable Ember Live Order Tracker */}
      {expanded ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Live order tracker"
        >
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:border dark:border-white/10 dark:bg-[#13161F] dark:text-slate-100 sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-white/[0.08]">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Live Order Tracker
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Synced across Call Center, Kitchen, Dispatch &amp; Rider
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Minimize tracker"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {trackedOrders.map((order) => {
                const stage = order.stage ?? ORDER_STAGES.PLACED;
                const stepIdx = stageToCustomerStepIndex(stage);
                const rider = getRiderById(order.assignedRiderId);
                const etaMins = computeOrderEtaMins(order);
                const selectedTip = pendingTips[order.id] ?? 0;
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/[0.08] dark:bg-[#171B26]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                          {order.id}
                        </p>
                        <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                          {order.restaurantName}
                        </h3>
                        {order.orderSummary ? (
                          <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                            {order.orderSummary}
                          </p>
                        ) : null}
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm dark:bg-[#0B0D12] dark:text-slate-100 dark:ring-1 dark:ring-white/10">
                          <Clock className="h-3 w-3 text-brand" />
                          {stage === ORDER_STAGES.DELIVERED
                            ? 'Delivered'
                            : stage === ORDER_STAGES.CANCELLED
                              ? 'Cancelled'
                              : `~${etaMins}m ETA`}
                        </span>
                        {order.customerPaid ? (
                          <p className="mt-1 tabular-nums text-xs font-bold text-slate-700 dark:text-slate-200">
                            {formatCurrency(order.customerPaid)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* 5-step Customer Tracking Progress Bar */}
                    <div className="mt-3 rounded-xl bg-white p-3 dark:border dark:border-white/[0.06] dark:bg-[#13161F]">
                      <div className="grid grid-cols-5 gap-1.5">
                        {CUSTOMER_TRACKING_STEPS.map((step, idx) => {
                          const done =
                            stage !== ORDER_STAGES.CANCELLED && idx <= stepIdx;
                          const current =
                            stage !== ORDER_STAGES.CANCELLED && idx === stepIdx;
                          return (
                            <div key={step.id} className="min-w-0 text-center">
                              <div
                                className={`h-1.5 w-full rounded-full ${
                                  done ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-white/10'
                                }`}
                              />
                              <p
                                className={`mt-1 truncate text-[10px] font-semibold ${
                                  current
                                    ? 'text-brand dark:text-rose-400'
                                    : done
                                      ? 'text-slate-900 dark:text-white'
                                      : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {step.label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Assigned Rider Courier Card */}
                    {rider && stage !== ORDER_STAGES.CANCELLED ? (
                      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-white/[0.08] dark:bg-[#13161F]">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white dark:bg-brand/20 dark:text-rose-300 dark:ring-1 dark:ring-brand/35">
                            {rider.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {rider.name}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              Delivery Partner · {rider.vehicle}
                            </p>
                          </div>
                        </div>
                        <a
                          href={`tel:${rider.phone.replace(/[^\d+]/g, '')}`}
                          aria-label={`Call ${rider.name}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    ) : null}

                    {/* Post-Delivery Dual Rating & Verified Review (persists into Dexie v2 reviews!) */}
                    {stage === ORDER_STAGES.DELIVERED ? (
                      <div className="mt-3 space-y-2.5 rounded-xl bg-emerald-50 p-3.5 dark:border dark:border-emerald-500/25 dark:bg-[#0B2920]/70">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                            Delivery rating (Rider):
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => onRateOrder(order.id, star, selectedTip)}
                                aria-label={`Rate delivery ${star} stars`}
                                className="p-0.5 transition-transform hover:scale-110"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    (order.rating ?? 0) >= star
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                            Food rating ({order.restaurantName}):
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setFoodRatings((prev) => ({
                                    ...prev,
                                    [order.id]: star,
                                  }))
                                }
                                aria-label={`Rate food ${star} stars`}
                                className="p-0.5 transition-transform hover:scale-110"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    (foodRatings[order.id] ?? order.rating ?? 5) >= star
                                      ? 'fill-emerald-400 text-emerald-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                            Bonus tip:
                          </span>
                          {TIP_AMOUNTS.map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() =>
                                setPendingTips((prev) => ({
                                  ...prev,
                                  [order.id]: amt,
                                }))
                              }
                              className={`rounded-full px-2.5 py-0.5 tabular-nums text-[11px] font-bold transition-colors ${
                                selectedTip === amt
                                  ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-slate-950'
                                  : 'bg-white text-emerald-800 hover:bg-emerald-100 dark:bg-black/35 dark:text-emerald-200 dark:hover:bg-black/50'
                              }`}
                            >
                              {amt === 0 ? 'None' : `+₹${amt}`}
                            </button>
                          ))}
                        </div>
                        {submittedReviews[order.id] ? (
                          <p className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Verified review published to Footer Reviews!
                          </p>
                        ) : (
                          <div className="space-y-2 pt-1">
                            <textarea
                              rows={2}
                              value={reviewComments[order.id] ?? ''}
                              onChange={(e) =>
                                setReviewComments((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              placeholder={`Share an honest review for ${order.restaurantName}…`}
                              className="w-full resize-none rounded-xl border border-emerald-300/70 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-emerald-500/30 dark:bg-[#13161F] dark:text-white dark:placeholder:text-slate-500 sm:text-xs"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const delivStars = order.rating || 5;
                                const foodStars = foodRatings[order.id] ?? delivStars;
                                onRateOrder(order.id, delivStars, selectedTip);
                                try {
                                  await saveVerifiedReview({
                                    orderId: order.id,
                                    restaurantId: order.restaurantId || order.restaurantName,
                                    restaurantName: order.restaurantName,
                                    customerName: order.customerName || 'Verified Diner',
                                    dishSummary: order.orderSummary || `${order.itemsCount} items`,
                                    foodRating: foodStars,
                                    deliveryRating: delivStars,
                                    comment: reviewComments[order.id] ?? '',
                                  });
                                } catch {
                                  // Ignore IndexedDB quota/privacy error
                                }
                                setSubmittedReviews((prev) => ({
                                  ...prev,
                                  [order.id]: true,
                                }));
                              }}
                              className="min-h-[38px] w-full rounded-xl bg-emerald-700 text-xs font-extrabold text-white transition-colors hover:bg-emerald-600 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                            >
                              Publish Verified Review →
                            </button>
                          </div>
                        )}
                      </div>
                    ) : stage !== ORDER_STAGES.CANCELLED ? (
                      <button
                        type="button"
                        onClick={() => {
                          setExpanded(false);
                          onOpenPartner(APP_MODES.PARTNER);
                        }}
                        className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-xs font-bold text-white hover:bg-slate-800 dark:bg-brand dark:hover:bg-brand-hover"
                      >
                        <Bike className="h-4 w-4 text-emerald-400 dark:text-white" />
                        <span>Open Team &amp; Rider Console to Move This Order</span>
                      </button>
                    ) : null}

                    {/* Compact Audit Timeline preview inside tracker */}
                    <div className="mt-3">
                      <OrderTimeline timeline={order.timeline?.slice(-4) ?? []} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};
