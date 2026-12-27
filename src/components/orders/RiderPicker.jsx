import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Bike, CheckCircle2, X } from 'lucide-react';
import { EASE_SMOOTH } from '@/utils/motion';

/**
 * Least-busy-first rider assignment picker modal (Ember Kitchen Dispatch pattern).
 * Lists active riders sorted ascending by their active trip load.
 */
export const RiderPicker = ({
  order,
  riders = [],
  onSelectRider,
  onClose,
}) => {
  useEffect(() => {
    if (!order) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [order, onClose]);

  if (typeof document === 'undefined' || !order) return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Assign rider for ${order.id}`}
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-[#050609]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border border-fp-hairline bg-fp-card text-fp-text shadow-2xl sm:rounded-[24px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 shrink-0 rounded-full bg-fp-outline sm:hidden" />
        <div className="flex items-center justify-between border-b border-fp-hairline px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-fp-text">
              Assign Rider · {order.id}
            </h3>
            <p className="truncate text-xs text-fp-muted">
              Sorted least-busy first · {order.restaurantName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rider picker"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="safe-bottom-lg max-h-[60dvh] space-y-2 overflow-y-auto overscroll-contain p-4">
          {riders.map((rider, index) => {
            const isAssigned = order.assignedRiderId === rider.id;
            const isLeastBusy = index === 0;
            return (
              <li key={rider.id}>
                <button
                  type="button"
                  onClick={() => onSelectRider(rider.id)}
                  className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all ${
                    isAssigned
                      ? 'border-fp-emerald/50 bg-fp-emerald-tint/60'
                      : 'border-fp-hairline bg-fp-surface hover:border-fp-crimson/50 hover:bg-fp-card-high'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fp-crimson/15 text-xs font-bold text-fp-crimson ring-1 ring-fp-crimson/35">
                      {rider.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-fp-text">
                          {rider.name}
                        </p>
                        {rider.isCurrentUser ? (
                          <span className="rounded-full bg-fp-card-high px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-fp-muted">
                            You
                          </span>
                        ) : null}
                        {isLeastBusy ? (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                            Least Busy
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-[11px] text-fp-muted">
                        {rider.vehicle} · {rider.zone}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end">
                    {isAssigned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Current
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 tabular-nums text-xs font-bold text-amber-600 dark:text-amber-300">
                        <Bike className="h-3.5 w-3.5" />
                        {rider.activeCount} active
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </motion.div>
    </motion.div>,
    document.body
  );
};
