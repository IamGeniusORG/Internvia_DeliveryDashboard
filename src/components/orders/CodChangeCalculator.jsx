import { useState } from 'react';
import { Banknote } from 'lucide-react';
import { calculateChange, COD_TENDER_CHIPS } from '@/domain/cod';
import { formatCurrency } from '@/utils/formatters';

/**
 * Compact COD Change Calculator with Quick Bill Tender Chips for doorstep drops.
 */
export const CodChangeCalculator = ({ codAmount = 0 }) => {
  const [tenderInput, setTenderInput] = useState(String(codAmount || 0));

  const safeDue = Math.max(0, Number(codAmount) || 0);
  const tendered = Math.max(0, Number(tenderInput) || 0);
  const result = calculateChange(tendered, safeDue);

  return (
    <div className="rounded-[12px] border border-fp-amber/35 bg-fp-amber-tint/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-fp-on-amber">
          <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Doorstep Change Calc</span>
        </p>
        <span className="tabular-nums text-[12px] font-bold text-fp-text">
          Due {formatCurrency(safeDue)}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {COD_TENDER_CHIPS.map((chip) => {
          const val = chip.amount ?? safeDue;
          const active = Math.round(tendered) === Math.round(val);
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setTenderInput(String(val))}
              className={`min-h-[40px] rounded-lg border px-3 tabular-nums text-[12px] font-bold transition-colors active:scale-[0.97] ${
                active
                  ? 'border-fp-amber bg-fp-amber text-slate-950'
                  : 'border-fp-hairline bg-fp-card text-fp-text hover:border-fp-amber/60'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-fp-hairline bg-fp-card px-2.5">
          <span className="text-[12px] font-semibold text-fp-muted">Cash ₹</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={tenderInput}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '' || Number(raw) >= 0) setTenderInput(raw);
            }}
            aria-label="Customer cash tendered"
            className="min-h-[44px] w-full bg-transparent tabular-nums text-base font-bold text-fp-text outline-none sm:text-[13px]"
          />
        </label>

        <div
          className={`shrink-0 rounded-xl px-3 py-2 text-right ${
            result.isShort
              ? 'bg-fp-crimson-tint text-fp-on-crimson-tint'
              : result.isExact
                ? 'bg-fp-emerald-tint text-fp-on-emerald'
                : 'bg-fp-card text-fp-text ring-1 ring-fp-amber/40'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-85">
            {result.isShort ? 'Short by' : result.isExact ? 'Exact cash' : 'Return Change'}
          </p>
          <p className="tabular-nums text-[15px] font-extrabold leading-tight">
            {result.isShort
              ? formatCurrency(result.shortfall)
              : formatCurrency(result.change)}
          </p>
        </div>
      </div>
    </div>
  );
};
