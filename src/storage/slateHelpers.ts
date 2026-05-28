import type { DataSourceName, Tournament, TournamentCalendarEvent } from '../data/types';
import type { SlateOption } from './types';

export const ACTIVE_COMPETITION_ID = 'fantasy-golf-tracker-default';
export const ACTIVE_COMPETITION_SLUG = 'fantasy-golf-tracker-default';
export const ACTIVE_SLATE_ID = 'fantasy-golf-tracker-current-slate';

export const createSlateIdForTournament = (source: DataSourceName, sourceEventId: string): string =>
  `slate-${source}-${sourceEventId}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-');

export const getTournamentSourceEventId = (tournament: Tournament, source: DataSourceName): string =>
  tournament.id || `${source}-${tournament.name}-${tournament.startsAt}`;

export const getCalendarEventSourceEventId = (event: TournamentCalendarEvent): string =>
  event.sourceEventId || `${event.source}-${event.name}-${event.startsAt}`;

export const createSlateOptionLabel = (option: Pick<SlateOption, 'label' | 'source' | 'isCurrent'>): string => {
  if (option.isCurrent) return option.label;
  if (option.source === 'espn') return `${option.label} (ESPN)`;
  if (option.source === 'mock') return `${option.label} (Mock)`;
  return option.label;
};

export const createLegacySlateOption = (): SlateOption => ({
  id: ACTIVE_SLATE_ID,
  label: 'Local Browser Slate',
  detail: 'Local fallback slate',
  isCurrent: true,
});

export const isLegacySlateOption = (option: Pick<SlateOption, 'id'>): boolean => option.id === ACTIVE_SLATE_ID;

export const getPreferredSlateId = (options: SlateOption[], fallbackId = ACTIVE_SLATE_ID): string =>
  options.find((option) => !isLegacySlateOption(option))?.id ?? fallbackId;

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

export const calendarEventToSlateOption = (event: TournamentCalendarEvent, source: DataSourceName = event.source): SlateOption => {
  const sourceEventId = getCalendarEventSourceEventId(event);
  return {
    id: createSlateIdForTournament(source, sourceEventId),
    label: event.name,
    detail: event.startsAt ? new Date(event.startsAt).toLocaleDateString() : 'Tournament slate',
    isCurrent: false,
    source,
    sourceEventId,
  };
};
