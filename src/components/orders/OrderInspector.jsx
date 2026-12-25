import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Navigation,
  Phone,
  X,
} from 'lucide-react';
import {
  ORDER_ACTION_LABELS,
  ORDER_STATUS,
  ORDER_STATUS_SEQUENCE,
} from '@/utils/constants';
import { getOrderPayout } from '@/utils/calculations';
import { getOrderThumbnail } from '@/utils/orderMedia';
import { formatCurrency, formatTime } from '@/utils/formatters';
import { RouteMap } from '@/components/orders/RouteMap';
import { FullScreenMapModal } from '@/components/orders/FullScreenMapModal';

export const OrderInspector = ({
  order,
  isOnline,
  onAdvance,
  onReject,
  onClose,
}) => {
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [sharedGps, setSharedGps] = useState(null);

  if (!order) return null;

  const isPending = order.status === ORDER_STATUS.PENDING;
  const isDelivered = order.status === ORDER_STATUS.DELIVERED;
  const acceptBlocked = isPending && !isOnline;
  const totalPayout = getOrderPayout(order);
  const actionLabel = ORDER_ACTION_LABELS[order.status];
  const thumb = getOrderThumbnail(order.restaurantName);
  const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(order.status);

  return (
    <div className="overflow-hidden rounded-[16px] border border-fp-hairline bg-fp-card">
      {/* Edge-to-edge animated dark route map */}
      <div className="relative">
        <RouteMap
          order={order}
          onExpand={(gps) => {
            setSharedGps(gps);
            setFullMapOpen(true);
          }}
        />
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trip inspector"
            className="absolute right-3 top-12 flex h-8 w-8 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface/90 text-fp-text backdrop-blur-md"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Restaurant header + Call / Navigate icons + Trip Payout */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={thumb}
              alt={order.restaurantName}
              className="h-12 w-12 shrink-0 rounded-[12px] object-cover ring-1 ring-fp-hairline"
            />
            <div className="min-w-0">
              <h2 className="truncate text-[16px] font-bold text-fp-text">
                {order.restaurantName}
              </h2>
              <p className="truncate text-[12px] text-fp-muted">
                <span className="tabular-nums">#{order.id}</span> · {order.customerName}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label={`Call ${order.customerName}`}
              title={`Call ${order.customerName}`}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-fp-hairline bg-fp-high text-fp-muted transition-colors hover:text-fp-text sm:flex"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setFullMapOpen(true)}
              aria-label="Open fullscreen route navigation"
              title="Open fullscreen route navigation"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-fp-crimson/35 bg-fp-crimson-tint text-fp-crimson transition-colors hover:bg-fp-crimson hover:text-white sm:flex"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="pl-1 text-right">
              <p className="text-[10px] font-medium text-fp-muted">Trip Payout</p>
              <p className="tabular-nums text-[20px] font-bold leading-tight text-fp-text">
                {formatCurrency(totalPayout)}
              </p>
            </div>
          </div>
        </div>

        {/* Two-column details: Pickup/Drop-off + Order Items box (matches Stitch desktop screen) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="space-y-3 sm:col-span-7">
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-fp-emerald"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-fp-muted">Pickup</p>
                <p className="text-[13px] font-medium text-fp-text">
                  {order.pickupAddress}
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-fp-crimson"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-fp-muted">Drop-off</p>
                <p className="text-[13px] font-medium text-fp-text">
                  {order.dropoffAddress}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[12px] border border-fp-hairline bg-fp-surface p-3 sm:col-span-5">
            <p className="text-[11px] font-medium text-fp-muted">
              Order Items ({order.itemsCount})
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-fp-text">
              {order.orderSummary ||
                `${order.itemsCount}× Signature kitchen combo & accompaniment`}
            </p>
            <p className="mt-1.5 tabular-nums text-[11px] text-fp-muted">
              Base {formatCurrency(order.baseFare)} · Tip {formatCurrency(order.tip)}
            </p>
          </div>
        </div>

        {/* Full-width 4-segment labeled milestone bar */}
        <div className="grid grid-cols-4 gap-2 pt-1">
          {ORDER_STATUS_SEQUENCE.map((step, index) => {
            const done = index <= currentIdx;
            const isCurrent = index === currentIdx;
            return (
              <div key={step} className="min-w-0">
                <div
                  className={`h-1.5 w-full rounded-full transition-colors duration-250 ${
                    done ? 'bg-fp-emerald' : 'bg-fp-high'
                  }`}
                />
                <p
                  className={`mt-1.5 truncate text-center text-[11px] font-semibold ${
                    isCurrent
                      ? 'text-fp-emerald'
                      : done
                        ? 'text-fp-text'
                        : 'text-fp-muted'
                  }`}
                >
                  {step}
                </p>
              </div>
            );
          })}
        </div>

        {/* Primary Action CTA */}
        {isDelivered ? (
          <div className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-fp-emerald/30 bg-fp-emerald-tint px-4 text-[13px] font-semibold text-fp-on-emerald">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Completed at {formatTime(order.deliveredAt)}
            </span>
            {order.rating ? (
              <span className="tabular-nums font-bold text-fp-amber">
                ★ {order.rating.toFixed(1)}
              </span>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            {isPending ? (
              <button
                type="button"
                onClick={() => onReject(order.id)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-[12px] border border-fp-hairline bg-fp-high px-5 text-[14px] font-semibold text-fp-text transition-colors duration-150 hover:border-fp-crimson/40 hover:bg-fp-crimson-tint hover:text-fp-on-crimson-tint"
              >
                Skip
              </button>
            ) : null}
            <button
              type="button"
              disabled={acceptBlocked}
              onClick={() => onAdvance(order.id)}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-[14px] font-semibold transition-all duration-150 ${
                acceptBlocked
                  ? 'cursor-not-allowed border border-fp-hairline bg-fp-high text-fp-muted'
                  : 'bg-fp-crimson text-white hover:bg-brand-hover active:scale-[0.99]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{acceptBlocked ? 'Go Online to Accept' : actionLabel}</span>
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {fullMapOpen ? (
          <FullScreenMapModal
            order={order}
            initialGpsCoords={sharedGps}
            isOnline={isOnline}
            onAdvance={onAdvance}
            onClose={() => setFullMapOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
};
