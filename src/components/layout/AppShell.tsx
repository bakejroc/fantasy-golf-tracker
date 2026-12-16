import type { ReactNode } from 'react';
import type { DataSourceName } from '../../data/types';
import type { StorageStatus } from '../../storage/types';
import { MobileNav } from './MobileNav';
import { TopNav, type AppTab } from './TopNav';

interface AppShellProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  sourceName: DataSourceName;
  storageStatus: StorageStatus;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: ReactNode;
}

export function AppShell({ activeTab, onTabChange, sourceName, storageStatus, theme, onToggleTheme, children }: AppShellProps) {
  return (
    <main className="min-h-screen bg-[#f3f6f2] text-slate-950 dark:bg-[#071018] dark:text-slate-100">
      <TopNav
        activeTab={activeTab}
        onTabChange={onTabChange}
        sourceName={sourceName}
        storageStatus={storageStatus}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />
      <div className="mx-auto max-w-[1440px] px-4 py-5 pb-28 sm:px-6 lg:px-8 lg:pb-8">
        {!storageStatus.isShared && (
          <p role="status" className="mb-3 text-xs text-slate-600 dark:text-slate-300">
            <strong>{storageStatus.error ? 'Shared storage unavailable.' : 'Local-only slate.'}</strong>{' '}
            Changes stay in this browser and won’t sync to other people or devices.
          </p>
        )}
        {children}
      </div>
      <MobileNav activeTab={activeTab} onTabChange={onTabChange} />
    </main>
  );
}

export type { AppTab };
