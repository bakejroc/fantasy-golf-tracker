import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon?: ReactNode;
}

export function StatCard({ label, value, detail, icon }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/78 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-950 dark:text-white">{value}</p>
        </div>
        {icon && <div className="rounded-xl bg-sky-50 p-2 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">{icon}</div>}
      </div>
      {detail && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{detail}</p>}
    </div>
  );
}
