import { useMemo, useState } from 'react';
import { formatCurrency } from '@/utils/formatters';

export const EarningsChart = ({ dailyData, weeklyData }) => {
  const [range, setRange] = useState('weekly');
  const [selectedIndex, setSelectedIndex] = useState(null);

  const data = range === 'daily' ? dailyData : weeklyData;

  const totalRangePayout = useMemo(
    () => data.reduce((sum, item) => sum + item.payout, 0),
    [data]
  );
  const avgRangePayout = useMemo(
    () => (data.length > 0 ? Math.round(totalRangePayout / data.length) : 0),
    [data, totalRangePayout]
  );

  const maxPayout = useMemo(() => {
    const highest = data.reduce(
      (max, item) => (item.payout > max ? item.payout : max),
      0
    );
    if (highest === 0) return 800;
    return Math.ceil(highest / 400) * 400;
  }, [data]);

  const activeDatumIndex = useMemo(() => {
    if (selectedIndex !== null && data[selectedIndex]) return selectedIndex;
    if (range === 'weekly' && data.length > 0) return data.length - 1;
    let bestIdx = 0;
    data.forEach((item, idx) => {
      if (item.payout > (data[bestIdx]?.payout ?? -1)) bestIdx = idx;
    });
    return bestIdx;
  }, [data, selectedIndex, range]);

  const handleRangeChange = (nextRange) => {
    setRange(nextRange);
    setSelectedIndex(null);
  };

  const midTick = Math.round(maxPayout / 2);

  return (
    <section
      className="min-w-0 rounded-[16px] border border-fp-hairline bg-fp-card p-4 sm:p-5"
      aria-label="Weekly earnings chart"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold text-fp-text">
            {range === 'weekly' ? 'Weekly Earnings' : 'Daily Slot Earnings'}
          </h2>
          <p className="mt-0.5 tabular-nums text-[12px] text-fp-muted">
            {formatCurrency(totalRangePayout)} total · {formatCurrency(avgRangePayout)}/
            {range === 'weekly' ? 'day' : 'slot'} avg
          </p>
        </div>

        {/* Stitch pill toggle */}
        <div
          className="inline-flex shrink-0 rounded-full border border-fp-hairline bg-fp-high p-0.5"
          role="tablist"
          aria-label="Chart timeframe"
        >
          {[
            { id: 'daily', label: 'Daily' },
            { id: 'weekly', label: 'Weekly' },
          ].map((option) => {
            const isSelected = range === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleRangeChange(option.id)}
                className={`min-h-[30px] rounded-full px-3.5 text-[12px] font-semibold transition-colors duration-150 ${
                  isSelected
                    ? 'bg-fp-crimson text-white'
                    : 'text-fp-muted hover:text-fp-text'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bar chart with horizontal dashed gridlines matching Stitch earnings screen */}
      <div className="relative mt-6 flex gap-2 sm:gap-3">
        <div
          className="flex h-44 shrink-0 flex-col justify-between pb-6 text-right tabular-nums text-[10px] font-medium text-fp-muted sm:text-[11px]"
          aria-hidden="true"
        >
          <span>{formatCurrency(maxPayout)}</span>
          <span>{formatCurrency(midTick)}</span>
          <span>₹0</span>
        </div>

        <div className="relative min-w-0 flex-1">
          {/* Dashed reference lines */}
          <div className="pointer-events-none absolute inset-x-0 bottom-6 top-0 flex flex-col justify-between">
            <span className="border-t border-dashed border-fp-hairline" />
            <span className="border-t border-dashed border-fp-hairline" />
            <span className="border-t border-fp-hairline" />
          </div>

          <div
            className="relative grid h-44 items-end gap-1.5 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
            }}
          >
            {data.map((item, idx) => {
              const heightPct =
                item.payout > 0
                  ? Math.max(10, Math.round((item.payout / maxPayout) * 100))
                  : 4;
              const isActive = idx === activeDatumIndex;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  aria-label={`${item.label}: ${formatCurrency(item.payout)}, ${item.orders} trips`}
                  className="flex h-full min-w-0 flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
                >
                  <div className="flex h-full w-full flex-col items-center justify-end pb-0.5">
                    {isActive && item.payout > 0 ? (
                      <span className="mb-1 tabular-nums text-[11px] font-bold text-fp-text">
                        {formatCurrency(item.payout)}
                      </span>
                    ) : null}
                    <div
                      className={`w-full max-w-[28px] rounded-t-lg transition-all duration-300 ${
                        isActive
                          ? 'bg-fp-crimson shadow-[0_0_16px_rgba(226,55,68,0.28)]'
                          : 'bg-fp-hairline hover:bg-fp-outline'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`w-full truncate text-center text-[10px] font-semibold sm:text-[11px] ${
                      isActive ? 'text-fp-text' : 'text-fp-muted'
                    }`}
                  >
                    {range === 'daily'
                      ? `${item.label.split('–')[0]}h`
                      : item.label === 'Today'
                        ? 'Today'
                        : item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
