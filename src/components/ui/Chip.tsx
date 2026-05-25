import type { ReactNode } from 'react';

type ChipTone = 'neutral' | 'good' | 'warn' | 'bad' | 'info';

interface ChipProps {
  children: ReactNode;
  tone?: ChipTone;
  className?: string;
}

const toneClasses: Record<ChipTone, string> = {
  neutral: 'border-slate-200 bg-white/80 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200',
  good: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200',
  warn: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100',
  bad: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200',
  info: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200',
};

export function Chip({ children, tone = 'neutral', className = '' }: ChipProps) {
  return (
    <span className={`inline-flex items-center justify-center rounded-full border px-2.5 py-1 text-xs font-black ${toneClasses[tone]} ${className}`}>
      {children}
    </span>
  );
}
