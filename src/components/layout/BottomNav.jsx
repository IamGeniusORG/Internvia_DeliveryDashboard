import { ReceiptText, TrendingUp, Wallet } from 'lucide-react';
import { NAV_TABS } from '@/utils/constants';
import { useDashboard } from '@/hooks/useDashboard';

const MOBILE_NAV_ITEMS = [
  { id: NAV_TABS.ORDERS, label: 'Orders', icon: ReceiptText },
  { id: NAV_TABS.EARNINGS, label: 'Earnings', icon: Wallet },
  { id: NAV_TABS.METRICS, label: 'Metrics', icon: TrendingUp },
];

export const BottomNav = () => {
  const { activeTab, setActiveTab } = useDashboard();

  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-fp-hairline bg-fp-surface/95 backdrop-blur-md md:hidden"
      aria-label="Mobile bottom navigation"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1">
        {MOBILE_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[12px] font-semibold transition-colors duration-150 active:scale-[0.97] ${
                isActive ? 'text-fp-crimson' : 'text-fp-muted hover:text-fp-text'
              }`}
            >
              {isActive ? (
                <span
                  className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-fp-crimson"
                  aria-hidden="true"
                />
              ) : null}
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
