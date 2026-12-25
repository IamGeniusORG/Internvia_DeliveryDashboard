import { Check } from 'lucide-react';
import { ORDER_STATUS_SEQUENCE } from '@/utils/constants';

export const OrderStatusStepper = ({ status, dark = false }) => {
  const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(status);

  return (
    <ol
      className="flex items-center gap-1"
      aria-label={`Order progress: ${status}`}
    >
      {ORDER_STATUS_SEQUENCE.map((step, index) => {
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isLast = index === ORDER_STATUS_SEQUENCE.length - 1;

        return (
          <li
            key={step}
            className={`flex min-w-0 items-center ${isLast ? 'shrink-0' : 'flex-1'}`}
          >
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold transition-colors ${
                  isCompleted
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : isCurrent
                      ? dark
                        ? 'border-brand bg-brand text-white ring-4 ring-brand/20'
                        : 'border-brand bg-brand text-white ring-4 ring-brand-soft'
                      : dark
                        ? 'border-white/15 bg-white/[0.04] text-slate-500'
                        : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={`hidden whitespace-nowrap text-[10px] font-medium sm:inline ${
                  isCompleted || isCurrent
                    ? dark
                      ? 'text-slate-200'
                      : 'text-slate-700'
                    : 'text-slate-500'
                }`}
              >
                {step}
              </span>
            </div>
            {!isLast ? (
              <span
                className={`mx-1 h-0.5 flex-1 rounded-full sm:mb-4 ${
                  index < currentIndex
                    ? 'bg-emerald-500'
                    : dark
                      ? 'bg-white/10'
                      : 'bg-slate-200'
                }`}
                aria-hidden="true"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
};
