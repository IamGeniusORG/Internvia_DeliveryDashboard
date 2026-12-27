import { useState } from 'react';
import { Banknote } from 'lucide-react';
import { calculateChange, COD_TENDER_CHIPS } from '@/domain/cod';
import { formatCurrency } from '@/utils/formatters';

/**
 * Compact COD Change Calculator with Quick Bill Tender Chips for doorstep drops.
 */
export const CodChangeCalculator = ({ codAmount = 0 }) => {
  const [tenderInput, setTenderInput] = useState(String(codAmount || 0));

  const tendered = Number(tenderInput) || 0;
  const result = calculateChange(tendered, codAmount);

  return (
    <div className="rounded-[12px] border border-fp-amber/35 bg-fp-amber-tint/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-fp-on-amber">
          <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Doorstep Change Calc</span>
        </p>
        <span className="tabular-nums text-[11px] font-bold text-fp-text">
          Due {formatCurrency(codAmount)}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {COD_TENDER_CHIPS.map((chip) => {
          const val = chip.amount ?? codAmount;
          const active = Math.round(tendered) === Math.round(val);
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setTenderInput(String(val))}
              className={`min-h-[34px] rounded-lg border px-2.5 tabular-nums text-[11px] font-bold transition-colors ${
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
          <span className="text-[11px] font-semibold text-fp-muted">Cash ₹</span>
          <input
            type="number"
            min="0"
            value={tenderInput}
            onChange={(e) => setTenderInput(e.target.value)}
            aria-label="Customer cash tendered"
            className="min-h-[38px] w-full bg-transparent tabular-nums text-[13px] font-bold text-fp-text outline-none"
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
          <p className="text-[9px] font-bold uppercase tracking-wider opacity-80">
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
