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
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_32%),#f5f7fb] text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.13),transparent_32%),radial-gradient(circle_at_top_right,rgba(96,165,250,0.12),transparent_32%),#071018] dark:text-slate-100">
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
          <p role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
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
