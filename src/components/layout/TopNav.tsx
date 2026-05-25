import { BarChart3, Moon, Search, ShieldCheck, Sun, Trophy, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DataSourceName } from '../../data/types';
import type { StorageStatus } from '../../storage/types';

export type AppTab = 'dashboard' | 'players' | 'teams' | 'exposure';

interface NavItem {
  id: AppTab;
  label: string;
  icon: ReactNode;
}

export const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 size={16} /> },
  { id: 'players', label: 'Players', icon: <Search size={16} /> },
  { id: 'teams', label: 'Teams', icon: <Users size={16} /> },
  { id: 'exposure', label: 'Exposure', icon: <Trophy size={16} /> },
];

interface TopNavProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  sourceName: DataSourceName;
  storageStatus: StorageStatus;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function TopNav({ activeTab, onTabChange, sourceName, storageStatus, theme, onToggleTheme }: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-slate-50/82 backdrop-blur-2xl dark:border-white/10 dark:bg-[#071018]/82">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <button type="button" onClick={() => onTabChange('dashboard')} className="flex min-w-0 items-center gap-3 text-left" title="Back to dashboard">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 font-black text-white shadow-glow">
            FG
          </span>
          <span className="min-w-0">
            <span className="block truncate text-lg font-black tracking-tight text-slate-950 dark:text-white">Fantasy Golf Tracker</span>
            <span className="block truncate text-xs font-semibold text-slate-500 dark:text-slate-400">Live scoring / exposure / outright book</span>
          </span>
        </button>

        <nav className="hidden items-center gap-2 lg:flex">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black transition ${
                activeTab === item.id
                  ? 'bg-gradient-to-r from-emerald-500 to-blue-600 text-white shadow-glow'
                  : 'border border-slate-200/80 bg-white/70 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08]'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white/75 px-3 py-2 text-xs font-black text-slate-600 shadow-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_5px_rgba(45,212,191,0.15)]" />
            {sourceName === 'espn' ? 'ESPN Live' : 'Mock'}
          </span>
          <span className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white/75 px-3 py-2 text-xs font-black text-slate-600 shadow-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 md:inline-flex">
            <ShieldCheck size={14} className={storageStatus.isShared ? 'text-emerald-500' : 'text-amber-500'} />
            {storageStatus.isShared ? 'Shared slate' : 'Local slate'}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/75 text-slate-700 shadow-sm hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08]"
            title={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
