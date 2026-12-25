import { useState } from 'react';
import { X } from 'lucide-react';
import { BackdropOverlay, PopModal } from '@/components/ui/MotionPrimitives';

const SORT_OPTIONS = [
  { id: 'recommended', label: 'Popularity / Recommended' },
  { id: 'rating', label: 'Rating: High to Low' },
  { id: 'deliveryTime', label: 'Delivery Time: Fastest First' },
  { id: 'costLow', label: 'Cost: Low to High' },
  { id: 'costHigh', label: 'Cost: High to Low' },
];

const RATING_OPTIONS = [0, 4.0, 4.3, 4.5];

export const FilterModal = ({ initial, onClose, onApply, onClear }) => {
  const [sortBy, setSortBy] = useState(initial.sortBy);
  const [minRating, setMinRating] = useState(initial.minRating);
  const [offersOnly, setOffersOnly] = useState(initial.offersOnly);
  const [pureVeg, setPureVeg] = useState(initial.pureVeg);

  return (
    <BackdropOverlay
      onClose={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <PopModal className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2
            id="filter-modal-title"
            className="text-xl font-bold text-slate-900"
          >
            Filters
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Sort by
            </h3>
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              {SORT_OPTIONS.map((option) => (
                <label
                  key={option.id}
                  className="flex min-h-[42px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  <input
                    type="radio"
                    name="sortBy"
                    checked={sortBy === option.id}
                    onChange={() => setSortBy(option.id)}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Minimum Rating
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {RATING_OPTIONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMinRating(value)}
                  className={`min-h-[40px] rounded-xl border px-4 text-xs font-bold transition-colors ${
                    minRating === value
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {value === 0 ? 'Any' : `${value.toFixed(1)}+ ★`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={(event) => setOffersOnly(event.target.checked)}
                className="h-4 w-4 accent-brand"
              />
              <span>Offers only</span>
            </label>
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={pureVeg}
                onChange={(event) => setPureVeg(event.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>Pure Veg only</span>
            </label>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => {
              onClear();
              onClose();
            }}
            className="min-h-[44px] rounded-xl px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={() => {
              onApply({ sortBy, minRating, offersOnly, pureVeg });
              onClose();
            }}
            className="min-h-[44px] rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-hover"
          >
            Apply
          </button>
        </div>
      </PopModal>
    </BackdropOverlay>
  );
};
