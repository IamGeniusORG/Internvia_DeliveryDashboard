import { useEffect, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  ChevronUp,
  Clock,
  Star,
  X,
} from 'lucide-react';
import { APP_MODES, ORDER_STATUS } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { OrderStatusStepper } from '@/components/orders/OrderStatusStepper';

const STATUS_COPY = {
  [ORDER_STATUS.PENDING]: 'Sent live — waiting for a partner to accept',
  [ORDER_STATUS.ACCEPTED]: 'Partner accepted and heading to restaurant',
  [ORDER_STATUS.PICKED_UP]: 'Picked up! Racing toward your doorstep',
  [ORDER_STATUS.DELIVERED]: 'Delivered! Rate your partner below',
};

const formatElapsed = (createdAt, nowMs) => {
  const start = new Date(createdAt).getTime();
  if (Number.isNaN(start)) return '0:00';
  const secs = Math.max(0, Math.floor((nowMs - start) / 1000));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
};

export const LiveOrderTracker = ({
  trackedOrders,
  onRateOrder,
  onOpenPartner,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const latestOrder = trackedOrders[0];
  const hasActiveOrder = trackedOrders.some(
    (order) => order.status !== ORDER_STATUS.DELIVERED
  );

  useEffect(() => {
    if (!hasActiveOrder) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasActiveOrder]);

  if (!latestOrder) return null;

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
              {latestOrder.status === ORDER_STATUS.DELIVERED ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Bike className="h-5 w-5 animate-pulse" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold">
                {latestOrder.id} · {latestOrder.status}
              </p>
              <p className="truncate text-[11px] text-slate-300">
                {latestOrder.restaurantName}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs font-bold text-emerald-400">
            {latestOrder.status !== ORDER_STATUS.DELIVERED ? (
              <span className="tabular-nums">
                {formatElapsed(latestOrder.createdAt, nowMs)}
              </span>
            ) : (
              <span>Rate</span>
            )}
            <ChevronUp className="h-4 w-4 text-slate-400" />
          </div>
        </button>
      ) : null}

      {/* Expandable real-time tracker panel */}
      {expanded ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Live order tracker"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Live Order Tracker
                </h2>
                <p className="text-xs text-slate-500">
                  Updates instantly when the partner advances the order
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Minimize tracker"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {trackedOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="tabular-nums text-xs font-bold text-slate-500">
                        {order.id}
                      </p>
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {order.restaurantName}
                      </h3>
                      {order.orderSummary ? (
                        <p className="mt-0.5 truncate text-xs text-slate-600">
                          {order.orderSummary}
                        </p>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm">
                        <Clock className="h-3 w-3 text-brand" />
                        {order.status === ORDER_STATUS.DELIVERED
                          ? 'Done'
                          : formatElapsed(order.createdAt, nowMs)}
                      </span>
                      {order.customerPaid ? (
                        <p className="mt-1 tabular-nums text-xs font-bold text-slate-700">
                          {formatCurrency(order.customerPaid)}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <p className="mt-3 text-xs font-semibold text-brand">
                    {STATUS_COPY[order.status]}
                  </p>

                  <div className="mt-3 rounded-xl bg-white p-3">
                    <OrderStatusStepper status={order.status} />
                  </div>

                  {order.status === ORDER_STATUS.DELIVERED ? (
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5">
                      <span className="text-xs font-bold text-emerald-800">
                        Rate delivery:
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => onRateOrder(order.id, star)}
                            aria-label={`Rate ${star} stars`}
                            className="p-0.5 transition-transform hover:scale-110"
                          >
                            <Star
                              className={`h-5 w-5 ${
                                (order.rating ?? 0) >= star
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setExpanded(false);
                        onOpenPartner(APP_MODES.PARTNER);
                      }}
                      className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Bike className="h-4 w-4 text-emerald-400" />
                      <span>Open Partner Dashboard to Fulfill This Order</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};
