const TONE_MAP = {
  brand: 'bg-brand/15 text-brand border border-brand/25',
  emerald: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25',
  amber: 'bg-amber-500/15 text-amber-400 border border-amber-500/25',
  blue: 'bg-sky-500/15 text-sky-400 border border-sky-500/25',
  slate: 'bg-white/[0.06] text-slate-300 border border-white/[0.08]',
  rose: 'bg-rose-500/15 text-rose-400 border border-rose-500/25',
};

export const StatCard = ({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'slate',
  className = '',
}) => (
  <article
    className={`min-w-0 rounded-2xl border border-white/[0.08] bg-[#13161F] p-4 shadow-sm transition-colors hover:border-white/[0.15] sm:p-5 ${className}`}
  >
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="mt-1.5 tabular-nums text-2xl font-bold tracking-tight text-white">
          {value}
        </p>
      </div>
      {Icon ? (
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONE_MAP[tone] ?? TONE_MAP.slate}`}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
    </div>
    {subtext ? (
      <p className="mt-2.5 truncate text-xs text-slate-400">{subtext}</p>
    ) : null}
  </article>
);
