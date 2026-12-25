import {
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { ORDER_ACTION_LABELS, ORDER_STATUS } from '@/utils/constants';
import { getOrderPayout } from '@/utils/calculations';
import {
  formatCurrency,
  formatDistance,
  formatDuration,
  formatTime,
} from '@/utils/formatters';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OrderStatusStepper } from '@/components/orders/OrderStatusStepper';

export const OrderCard = ({ order, isOnline, onAdvance, onReject }) => {
  const isPending = order.status === ORDER_STATUS.PENDING;
  const isDelivered = order.status === ORDER_STATUS.DELIVERED;
  const acceptBlocked = isPending && !isOnline;
  const totalPayout = getOrderPayout(order);
  const actionLabel = ORDER_ACTION_LABELS[order.status];

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums text-xs font-bold tracking-wide text-slate-500">
              {order.id}
            </span>
            <StatusBadge status={order.status} pulse={isPending && isOnline} />
            {order.source === 'storefront' ? (
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand">
                Live Customer
              </span>
            ) : order.source === 'live-stream' ? (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                Auto Dispatch
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 truncate font-display text-lg font-bold tracking-tight text-slate-900">
            {order.restaurantName}
          </h3>
        </div>
        <div className="shrink-0 text-right">
          <p className="tabular-nums text-lg font-extrabold text-emerald-700">
            {formatCurrency(totalPayout)}
          </p>
          <p className="tabular-nums text-[11px] font-medium text-slate-500">
            {formatCurrency(order.baseFare)} + {formatCurrency(order.tip)} tip
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Store
            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Pickup
            </p>
            <p className="truncate text-sm font-medium text-slate-800">
              {order.pickupAddress}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 items-start gap-2.5">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Drop-off · {order.customerName}
            </p>
            <p className="truncate text-sm font-medium text-slate-800">
              {order.dropoffAddress}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Navigation className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          {formatDistance(order.distanceKm)}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          {isDelivered
            ? `Done in ${formatDuration(order.actualMins ?? order.estimatedMins)}`
            : `ETA ${formatDuration(order.estimatedMins)}`}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <ShoppingBag
            className="h-3.5 w-3.5 text-slate-400"
            aria-hidden="true"
          />
          {order.itemsCount} {order.itemsCount === 1 ? 'item' : 'items'}
        </span>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <OrderStatusStepper status={order.status} />
      </div>

      <div className="mt-4 flex items-center gap-2">
        {isDelivered ? (
          <div className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-700">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Completed at {formatTime(order.deliveredAt)}
            </span>
            {order.rating ? (
              <span className="tabular-nums font-bold">
                ★ {order.rating.toFixed(1)}
              </span>
            ) : null}
          </div>
        ) : (
          <>
            {isPending ? (
              <button
                type="button"
                onClick={() => onReject(order.id)}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Skip</span>
              </button>
            ) : null}
            <button
              type="button"
              disabled={acceptBlocked}
              onClick={() => onAdvance(order.id)}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 text-sm font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                acceptBlocked
                  ? 'cursor-not-allowed bg-slate-300 text-slate-600'
                  : order.status === ORDER_STATUS.PICKED_UP
                    ? 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-600'
                    : 'bg-brand hover:bg-brand-hover focus-visible:ring-brand'
              }`}
            >
              {acceptBlocked ? 'Go Online to Accept' : actionLabel}
            </button>
          </>
        )}
      </div>
    </article>
  );
};
