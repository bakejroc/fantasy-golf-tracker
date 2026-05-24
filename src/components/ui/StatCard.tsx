import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon?: ReactNode;
}

export function StatCard({ label, value, detail, icon }: StatCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">{value}</p>
        </div>
        {icon && <div className="rounded-md bg-blue-50 p-2 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300">{icon}</div>}
      </div>
      {detail && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{detail}</p>}
    </div>
  );
}
