import { useEffect } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { APP_MODES, NAV_TABS } from '@/utils/constants';
import { DashboardProvider } from '@/context/DashboardContext';
import { useDashboard } from '@/hooks/useDashboard';
import { AppShell } from '@/components/layout/AppShell';
import { OrdersView } from '@/components/orders/OrdersView';
import { EarningsView } from '@/components/earnings/EarningsView';
import { MetricsView } from '@/components/metrics/MetricsView';
import { LandingView } from '@/components/landing/LandingView';
import { StorefrontView } from '@/components/storefront/StorefrontView';
import { ChefView } from '@/components/chef/ChefView';
import { FleetPulseHubView } from '@/components/fleet/FleetPulseHubView';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { ShareCardModal } from '@/components/ui/ShareCardModal';
import { LaunchSplash } from '@/components/ui/LaunchSplash';
import { PageTransition } from '@/components/ui/MotionPrimitives';

const DashboardContent = () => {
  const { appMode, activeTab, theme } = useDashboard();

  useEffect(() => {
    const titles = {
      [APP_MODES.LANDING]: 'crave ✦ — Live Food Delivery Ecosystem',
      [APP_MODES.STOREFRONT]: 'crave ✦ — Order Food in Kolkata',
      [APP_MODES.FLEETPULSE_HUB]: 'FleetPulse ✦ — Partner Restaurants & Shifts',
      [APP_MODES.CHEF]: 'Chef Studio ✦ — Live Kitchen Console',
      [APP_MODES.PARTNER]: 'FleetPulse ✦ — Rider Dispatch Cockpit',
    };
    document.title = titles[appMode] ?? 'crave ✦ — Live Food Ecosystem';
  }, [appMode]);

  const renderPartnerView = () => {
    switch (activeTab) {
      case NAV_TABS.EARNINGS:
        return <EarningsView />;
      case NAV_TABS.METRICS:
        return <MetricsView />;
      case NAV_TABS.ORDERS:
      default:
        return <OrdersView />;
    }
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {appMode === APP_MODES.LANDING ? (
          <PageTransition key="landing">
            <LandingView />
          </PageTransition>
        ) : appMode === APP_MODES.STOREFRONT ? (
          <PageTransition key="storefront">
            <StorefrontView />
          </PageTransition>
        ) : appMode === APP_MODES.FLEETPULSE_HUB ? (
          <PageTransition key="fleetpulse_hub">
            <FleetPulseHubView />
          </PageTransition>
        ) : appMode === APP_MODES.CHEF ? (
          <PageTransition key="chef">
            <ChefView />
          </PageTransition>
        ) : (
          <PageTransition key="partner">
            <AppShell>
              <AnimatePresence mode="wait">
                <PageTransition key={activeTab}>
                  {renderPartnerView()}
                </PageTransition>
              </AnimatePresence>
            </AppShell>
          </PageTransition>
        )}
      </AnimatePresence>
      {appMode !== APP_MODES.PARTNER ? <ToastContainer dark={theme === 'dark'} /> : null}
      <ShareCardModal />
      <LaunchSplash />
    </>
  );
};

export const App = () => (
  <MotionConfig reducedMotion="user">
    <DashboardProvider>
      <DashboardContent />
    </DashboardProvider>
  </MotionConfig>
);

export default App;
