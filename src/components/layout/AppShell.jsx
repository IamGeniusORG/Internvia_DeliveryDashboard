import { useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { BottomNav } from '@/components/layout/BottomNav';
import { TopHeader } from '@/components/layout/TopHeader';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { useDashboard } from '@/hooks/useDashboard';

export const AppShell = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { theme } = useDashboard();

  return (
    <div className="flex min-h-dvh w-full overflow-x-clip bg-fp-surface text-fp-text">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader />
        <main className="w-full flex-1 px-3.5 py-3.5 pb-28 sm:px-6 sm:py-5 md:pb-8 lg:px-8 xl:px-10">
          {children}
        </main>
      </div>
      <BottomNav />
      <ToastContainer dark={theme === 'dark'} />
    </div>
  );
};
