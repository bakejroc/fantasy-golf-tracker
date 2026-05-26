import type { DataSourceName, Tournament } from '../data/types';
import type { SlateOption } from './types';

export const ACTIVE_COMPETITION_ID = 'fantasy-golf-tracker-default';
export const ACTIVE_COMPETITION_SLUG = 'fantasy-golf-tracker-default';
export const ACTIVE_SLATE_ID = 'fantasy-golf-tracker-current-slate';

export const createSlateIdForTournament = (source: DataSourceName, sourceEventId: string): string =>
  `slate-${source}-${sourceEventId}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-');

export const getTournamentSourceEventId = (tournament: Tournament, source: DataSourceName): string =>
  tournament.id || `${source}-${tournament.name}-${tournament.startsAt}`;

export const createSlateOptionLabel = (option: Pick<SlateOption, 'label' | 'source' | 'isCurrent'>): string => {
  if (option.isCurrent) return option.label;
  if (option.source === 'espn') return `${option.label} (ESPN)`;
  if (option.source === 'mock') return `${option.label} (Mock)`;
  return option.label;
};

export const createLegacySlateOption = (): SlateOption => ({
  id: ACTIVE_SLATE_ID,
  label: 'Current Slate',
  detail: 'Legacy shared slate',
  isCurrent: true,
});

export const tournamentToSlateOption = (tournament: Tournament, source: DataSourceName): SlateOption => {
  const sourceEventId = getTournamentSourceEventId(tournament, source);
  return {
    id: createSlateIdForTournament(source, sourceEventId),
    label: tournament.name,
    detail: tournament.startsAt ? new Date(tournament.startsAt).toLocaleDateString() : 'Tournament slate',
    isCurrent: false,
    source,
    sourceEventId,
  };
};
