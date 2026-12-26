import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  Wallet,
} from 'lucide-react';
import { NAV_TABS } from '@/utils/constants';
import { useDashboard } from '@/hooks/useDashboard';

const NAV_ITEMS = [
  { id: NAV_TABS.ORDERS, label: 'Orders', icon: ReceiptText },
  { id: NAV_TABS.EARNINGS, label: 'Earnings', icon: Wallet },
  { id: NAV_TABS.METRICS, label: 'Metrics', icon: BarChart3 },
];

export const Sidebar = ({ collapsed, onToggleCollapse }) => {
  const { activeTab, setActiveTab, isOnline, toggleOnline } = useDashboard();

  return (
    <aside
      className={`hidden md:sticky md:top-0 md:flex md:h-screen md:shrink-0 md:self-start md:flex-col md:overflow-y-auto md:border-r md:border-fp-hairline md:bg-fp-lowest md:transition-[width] md:duration-200 ${
        collapsed ? 'md:w-[76px]' : 'md:w-[220px]'
      }`}
      aria-label="Primary sidebar"
    >
      {/* Top FleetPulse wordmark with red pulse dot */}
      <div
        className={`flex h-16 items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="h-3 w-3 shrink-0 rounded-full bg-fp-crimson shadow-[0_0_10px_rgba(226,55,68,0.6)]"
            aria-hidden="true"
          />
          {!collapsed ? (
            <span className="truncate text-[16px] font-bold tracking-tight text-fp-text">
              FleetPulse
            </span>
          ) : null}
        </div>
        {!collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-fp-muted transition-colors hover:bg-fp-high hover:text-fp-text"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {collapsed ? (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-fp-muted hover:bg-fp-high hover:text-fp-text"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Navigation rail matching Stitch screenshot */}
      <nav className="mt-2 flex-1 space-y-1.5 px-3" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={label}
              title={collapsed ? label : undefined}
              className={`flex min-h-[46px] w-full items-center rounded-xl text-[14px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fp-crimson ${
                collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
              } ${
                isActive
                  ? 'border border-fp-crimson/30 bg-fp-crimson-tint text-fp-crimson'
                  : 'border border-transparent text-fp-muted hover:bg-fp-card hover:text-fp-text'
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!collapsed ? <span className="truncate">{label}</span> : null}
            </button>
          );
        })}
      </nav>

      {/* Bottom pinned Shift Status pill switch (matches Stitch desktop screen) */}
      <div className="border-t border-fp-hairline p-4">
        {!collapsed ? (
          <p className="mb-2 text-[11px] font-medium text-fp-muted">
            Shift Status
          </p>
        ) : null}
        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          aria-label={isOnline ? 'Shift online, switch offline' : 'Shift offline, switch online'}
          onClick={toggleOnline}
          className={`flex min-h-[42px] w-full items-center rounded-xl border px-3 text-[13px] font-semibold transition-colors ${
            collapsed ? 'justify-center px-1.5' : 'justify-between'
          } ${
            isOnline
              ? 'border-fp-emerald/35 bg-fp-emerald-tint text-fp-on-emerald'
              : 'border-fp-crimson/35 bg-fp-crimson-tint text-fp-on-crimson-tint'
          }`}
        >
          {!collapsed ? <span>{isOnline ? 'Online' : 'Offline'}</span> : null}
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
              isOnline ? 'bg-fp-emerald' : 'bg-fp-crimson/70'
            }`}
            aria-hidden="true"
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-150 ${
                isOnline ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>
      </div>
    </aside>
  );
};
