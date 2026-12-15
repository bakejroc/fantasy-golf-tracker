import { navItems, type AppTab } from './TopNav';

interface MobileNavProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}

export function MobileNav({ activeTab, onTabChange }: MobileNavProps) {
  return (
    <nav aria-label="Tracker navigation" className="fixed inset-x-3 bottom-3 z-50 grid grid-cols-4 gap-2 rounded-3xl border border-slate-200/80 bg-white/88 p-2 shadow-soft backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/88 lg:hidden">
      {navItems.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-current={activeTab === item.id ? 'page' : undefined}
          onClick={() => onTabChange(item.id)}
          className={`grid place-items-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-black transition ${
            activeTab === item.id
              ? 'bg-gradient-to-r from-emerald-500 to-blue-600 text-white shadow-glow'
              : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]'
          }`}
        >
          {item.icon}
          <span>{item.label === 'Dashboard' ? 'Dash' : item.label}</span>
        </button>
      ))}
    </nav>
  );
}
