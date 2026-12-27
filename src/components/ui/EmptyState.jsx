export const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-fp-hairline bg-fp-card px-6 py-10 text-center">
    {Icon ? (
      <div
        className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-fp-high text-fp-muted"
        aria-hidden="true"
      >
        <Icon className="h-6 w-6" />
      </div>
    ) : null}
    <h3 className="text-base font-semibold text-fp-text">{title}</h3>
    <p className="mt-1.5 max-w-sm text-sm text-fp-muted">{description}</p>
    {actionLabel && onAction ? (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-fp-crimson px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fp-crimson"
      >
        {actionLabel}
      </button>
    ) : null}
  </div>
);
