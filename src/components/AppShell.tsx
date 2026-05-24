import { BarChart3, ClipboardList, Home, Search, UploadCloud } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DataSourceName } from '../data/types';
import { ThemeToggle } from './ThemeToggle';

export type AppTab = 'dashboard' | 'teams' | 'players' | 'upload';

interface AppShellProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  sourceName: DataSourceName;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: ReactNode;
}

const tabs: Array<{ id: AppTab; label: string; icon: ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <Home size={16} /> },
  { id: 'teams', label: 'Teams', icon: <ClipboardList size={16} /> },
  { id: 'players', label: 'Players', icon: <Search size={16} /> },
  { id: 'upload', label: 'Upload', icon: <UploadCloud size={16} /> },
];

export function AppShell({ activeTab, onTabChange, sourceName, theme, onToggleTheme, children }: AppShellProps) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-950 dark:bg-[#07111f] dark:text-slate-100">
      <div className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/75">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 font-black text-white shadow-glow">
                FG
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">Fantasy Golf Tracker</h1>
                <p className="truncate text-sm text-slate-500 dark:text-slate-400">Live syndicate standings and DraftKings scoring</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_5px_rgba(16,185,129,0.16)]" />
                {sourceName === 'espn' ? 'ESPN Live' : 'Mock'}
              </span>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-glow'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">{children}</div>
    </main>
  );
}
