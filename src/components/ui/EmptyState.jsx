export const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#13161F] px-6 py-12 text-center">
    {Icon ? (
      <div
        className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.06] text-slate-300"
        aria-hidden="true"
      >
        <Icon className="h-6 w-6" />
      </div>
    ) : null}
    <h3 className="text-base font-semibold text-white">{title}</h3>
    <p className="mt-1.5 max-w-sm text-sm text-slate-400">{description}</p>
    {actionLabel && onAction ? (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {actionLabel}
      </button>
    ) : null}
  </div>
);
