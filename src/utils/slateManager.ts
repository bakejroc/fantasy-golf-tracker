import type { TournamentCalendarEvent, TournamentCalendarStatus } from '../data/types';

export type SlateManagerFilter = 'all' | TournamentCalendarStatus;

export const filterTournamentCalendarEvents = (
  events: TournamentCalendarEvent[],
  query: string,
  filter: SlateManagerFilter,
): TournamentCalendarEvent[] => {
  const normalizedQuery = query.trim().toLowerCase();

  return events.filter((event) => {
    const matchesFilter = filter === 'all' || event.status === filter;
    const matchesQuery =
      !normalizedQuery ||
      `${event.name} ${event.sourceEventId} ${new Date(event.startsAt).getUTCFullYear()}`.toLowerCase().includes(normalizedQuery);
    return matchesFilter && matchesQuery;
  });
};

export const getTournamentCalendarLabel = (event?: TournamentCalendarEvent): string =>
  event ? `${event.name} (${new Date(event.startsAt).toLocaleDateString()})` : 'No tournament selected';

export const buildReplaceSlateConfirmation = (targetLabel: string): string =>
  `Replace the selected slate for ${targetLabel}? This will replace teams, Sheet 2 exposures, and outright positions for that tournament.`;

export const canWriteSharedTournamentSlate = (isSharedStorage: boolean, selectedCalendarEventId?: string): boolean =>
  !isSharedStorage || Boolean(selectedCalendarEventId);
