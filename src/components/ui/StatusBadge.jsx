import { ORDER_STATUS } from '@/utils/constants';

const STATUS_STYLES = {
  [ORDER_STATUS.PENDING]: {
    wrapper: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  [ORDER_STATUS.ACCEPTED]: {
    wrapper: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  [ORDER_STATUS.PICKED_UP]: {
    wrapper: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  [ORDER_STATUS.DELIVERED]: {
    wrapper: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  Online: {
    wrapper: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  Offline: {
    wrapper: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400',
  },
};

export const StatusBadge = ({ status, pulse = false, className = '' }) => {
  const style = STATUS_STYLES[status] ?? {
    wrapper: 'bg-white/[0.06] text-slate-300 border-white/10',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none ${style.wrapper} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${style.dot} ${pulse ? 'animate-live-dot' : ''}`}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
};
