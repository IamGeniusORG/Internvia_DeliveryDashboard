import { useMemo, useState } from 'react';
import { Receipt, Star } from 'lucide-react';
import { getPaymentLabel, isCashPayment } from '@/shared/orderWorkflow';
import { getOrderPayout } from '@/utils/calculations';
import { getOrderThumbnail } from '@/utils/orderMedia';
import { formatCurrency, formatTime } from '@/utils/formatters';
import { EmptyState } from '@/components/ui/EmptyState';

export const TripHistoryList = ({ deliveredOrders }) => {
  const [sortBy, setSortBy] = useState('recent');
  const [paymentFilter, setPaymentFilter] = useState('all');

  const counts = useMemo(() => {
    const cash = deliveredOrders.filter(isCashPayment).length;
    return {
      all: deliveredOrders.length,
      cash,
      digital: deliveredOrders.length - cash,
    };
  }, [deliveredOrders]);

  const sortedOrders = useMemo(() => {
    const filtered = deliveredOrders.filter((order) => {
      if (paymentFilter === 'cash') return isCashPayment(order);
      if (paymentFilter === 'digital') return !isCashPayment(order);
      return true;
    });
    const copy = [...filtered];
    if (sortBy === 'payout') {
      return copy.sort((a, b) => getOrderPayout(b) - getOrderPayout(a));
    }
    return copy.sort(
      (a, b) =>
        new Date(b.deliveredAt ?? 0).getTime() -
        new Date(a.deliveredAt ?? 0).getTime()
    );
  }, [deliveredOrders, paymentFilter, sortBy]);

  return (
    <section className="min-w-0 space-y-3" aria-label="Completed trip payouts">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-bold text-fp-text">
          Completed Trip Payouts
        </h2>
        <div className="flex items-center gap-2">
          {deliveredOrders.length > 1 ? (
            <select
              aria-label="Sort trip payouts"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="min-h-[38px] rounded-lg border border-fp-hairline bg-fp-card px-2.5 py-1 text-base font-semibold text-fp-text outline-none focus:border-fp-crimson sm:min-h-[32px] sm:text-[11px]"
            >
              <option value="recent">Recent</option>
              <option value="payout">Top pay</option>
            </select>
          ) : null}
        </div>
      </div>

      {/* Payment mode filter pills */}
      {deliveredOrders.length > 0 ? (
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Filter payouts by payment method"
        >
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'cash', label: `Cash (${counts.cash})` },
            { id: 'digital', label: `Digital (${counts.digital})` },
          ].map((pill) => {
            const active = paymentFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPaymentFilter(pill.id)}
                className={`min-h-[38px] rounded-full border px-3.5 tabular-nums text-[12px] font-semibold transition-colors sm:min-h-[32px] sm:text-[11px] ${
                  active
                    ? 'border-fp-crimson/40 bg-fp-crimson text-white'
                    : 'border-fp-hairline bg-fp-card text-fp-muted hover:text-fp-text'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {sortedOrders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={
            paymentFilter === 'all'
              ? 'No completed trips yet'
              : `No ${paymentFilter} trips yet`
          }
          description={
            paymentFilter === 'all'
              ? 'Deliver your first order today to populate your payout receipts.'
              : 'Switch the filter back to All to inspect other completed payouts.'
          }
          actionLabel={paymentFilter !== 'all' ? 'Show All Trips' : undefined}
          onAction={paymentFilter !== 'all' ? () => setPaymentFilter('all') : undefined}
        />
      ) : (
        <ul className="space-y-2.5">
          {sortedOrders.map((order) => {
            const isCod = isCashPayment(order);
            return (
              <li
                key={order.id}
                className="flex min-w-0 items-center justify-between gap-3 rounded-[16px] border border-fp-hairline bg-fp-card p-3 transition-colors hover:border-fp-outline/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={getOrderThumbnail(order.restaurantName)}
                    alt={order.restaurantName}
                    className="h-12 w-12 shrink-0 rounded-[12px] object-cover ring-1 ring-fp-hairline"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-bold text-fp-text">
                      {order.restaurantName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="tabular-nums text-[12px] text-fp-muted">
                        {formatTime(order.deliveredAt)}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          isCod
                            ? 'bg-fp-amber-tint text-fp-on-amber'
                            : 'bg-fp-high text-fp-muted'
                        }`}
                      >
                        {isCod ? 'Cash Paid' : getPaymentLabel(order)}
                      </span>
                      {order.rating ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-fp-emerald-tint px-2 py-0.5 tabular-nums text-[11px] font-bold text-fp-on-emerald">
                          {order.rating.toFixed(1)}
                          <Star className="h-2.5 w-2.5 fill-fp-on-emerald" aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <span className="shrink-0 tabular-nums text-[16px] font-bold text-fp-text">
                  {formatCurrency(getOrderPayout(order))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
