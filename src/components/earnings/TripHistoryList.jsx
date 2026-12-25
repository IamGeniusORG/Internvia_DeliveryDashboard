import { useMemo, useState } from 'react';
import { Receipt, Star } from 'lucide-react';
import { getOrderPayout } from '@/utils/calculations';
import { getOrderThumbnail } from '@/utils/orderMedia';
import { formatCurrency, formatTime } from '@/utils/formatters';
import { EmptyState } from '@/components/ui/EmptyState';

export const TripHistoryList = ({ deliveredOrders }) => {
  const [sortBy, setSortBy] = useState('recent');

  const sortedOrders = useMemo(() => {
    const copy = [...deliveredOrders];
    if (sortBy === 'payout') {
      return copy.sort((a, b) => getOrderPayout(b) - getOrderPayout(a));
    }
    return copy.sort(
      (a, b) =>
        new Date(b.deliveredAt ?? 0).getTime() -
        new Date(a.deliveredAt ?? 0).getTime()
    );
  }, [deliveredOrders, sortBy]);

  return (
    <section className="min-w-0 space-y-3" aria-label="Completed trip payouts">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-bold text-fp-text">
          Completed Trip Payouts
        </h2>
        <div className="flex items-center gap-2">
          <span className="tabular-nums text-[12px] font-medium text-fp-muted">
            {deliveredOrders.length} trips today
          </span>
          {deliveredOrders.length > 1 ? (
            <select
              aria-label="Sort trip payouts"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="rounded-lg border border-fp-hairline bg-fp-card px-2 py-1 text-[11px] font-semibold text-fp-text outline-none focus:border-fp-crimson"
            >
              <option value="recent">Recent</option>
              <option value="payout">Top pay</option>
            </select>
          ) : null}
        </div>
      </div>

      {sortedOrders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No completed trips yet"
          description="Deliver your first order today to populate your payout receipts."
        />
      ) : (
        <ul className="space-y-2.5">
          {sortedOrders.map((order) => (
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
                  <div className="mt-1 flex items-center gap-2">
                    <span className="tabular-nums text-[12px] text-fp-muted">
                      {formatTime(order.deliveredAt)}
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
          ))}
        </ul>
      )}
    </section>
  );
};
