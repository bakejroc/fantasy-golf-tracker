import type { PlayerStatus } from '../data/types';

export const formatPoints = (value: number): string =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value);

export const formatScoreToPar = (value?: number): string => {
  if (value === undefined) return '-';
  if (value === 0) return 'E';
  return value > 0 ? `+${value}` : `${value}`;
};

export const formatStatus = (status: PlayerStatus): string => {
  const labels: Record<PlayerStatus, string> = {
    scheduled: 'Scheduled',
    active: 'Active',
    'round-complete': 'Round complete',
    'made-cut': 'Made cut',
    'missed-cut': 'Missed cut',
    withdrawn: 'Withdrawn',
  };
  return labels[status];
};

export const statusClassName = (status: PlayerStatus): string => {
  const classes: Record<PlayerStatus, string> = {
    scheduled: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200',
    'round-complete': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-400/10 dark:text-indigo-200',
    'made-cut': 'bg-sky-100 text-sky-800 dark:bg-sky-400/10 dark:text-sky-200',
    'missed-cut': 'bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200',
    withdrawn: 'bg-rose-100 text-rose-800 dark:bg-rose-400/10 dark:text-rose-200',
  };
  return classes[status];
};
