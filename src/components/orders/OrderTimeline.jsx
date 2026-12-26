import { History } from 'lucide-react';
import { formatTime } from '@/utils/formatters';

const ROLE_DOT_COLOR = {
  Customer: 'bg-fp-amber',
  Rider: 'bg-fp-emerald',
  Chef: 'bg-sky-400',
};

export const OrderTimeline = ({ timeline = [] }) => {
  if (!Array.isArray(timeline) || timeline.length === 0) return null;

  return (
    <div className="rounded-[12px] border border-fp-hairline bg-fp-surface p-3">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-fp-muted">
          <History className="h-3.5 w-3.5 text-fp-crimson" aria-hidden="true" />
          <span>Order Timeline</span>
        </p>
        <span className="tabular-nums text-[10px] font-medium text-fp-muted">
          {timeline.length} {timeline.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      <ol className="space-y-2.5">
        {timeline.map((entry, idx) => {
          const isLast = idx === timeline.length - 1;
          const dotColor = ROLE_DOT_COLOR[entry.role] ?? 'bg-fp-crimson';
          return (
            <li key={entry.id ?? `${entry.action}-${idx}`} className="relative flex items-start gap-2.5 pl-1">
              {!isLast ? (
                <span
                  className="absolute left-[7px] top-3.5 h-[calc(100%+4px)] w-px bg-fp-hairline"
                  aria-hidden="true"
                />
              ) : null}
              <span
                className={`relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-fp-surface ${dotColor}`}
                aria-hidden="true"
              />
              <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-fp-text">
                    {entry.action}
                  </p>
                  <p className="truncate text-[11px] text-fp-muted">
                    {entry.actor} · {entry.role}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums text-[10px] font-medium text-fp-muted">
                  {formatTime(entry.timestamp)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
