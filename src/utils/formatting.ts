import type { PlayerStatus } from '../data/types';

export const formatPoints = (value: number): string =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value);

export const formatScoreToPar = (value?: number): string => {
  if (value === undefined) return 'E';
  if (value === 0) return 'E';
  return value > 0 ? `+${value}` : `${value}`;
};

export const formatStatus = (status: PlayerStatus): string => {
  const labels: Record<PlayerStatus, string> = {
    active: 'Active',
    'made-cut': 'Made cut',
    'missed-cut': 'Missed cut',
    withdrawn: 'Withdrawn',
  };
  return labels[status];
};

export const statusClassName = (status: PlayerStatus): string => {
  const classes: Record<PlayerStatus, string> = {
    active: 'bg-emerald-100 text-emerald-800',
    'made-cut': 'bg-sky-100 text-sky-800',
    'missed-cut': 'bg-amber-100 text-amber-800',
    withdrawn: 'bg-rose-100 text-rose-800',
  };
  return classes[status];
};
