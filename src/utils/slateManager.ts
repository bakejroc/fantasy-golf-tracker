import type { TournamentCalendarEvent, TournamentCalendarStatus } from '../data/types';
import type { SlateOption } from '../storage/types';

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
  `Replace the selected slate for ${targetLabel}? This replaces teams and, if included in the workbook, the Sheet 2 exposures and outright positions for that tournament.`;

export const canWriteSharedTournamentSlate = (
  isSharedStorage: boolean,
  selectedCalendarEventId?: string,
  loadedSlate?: Pick<SlateOption, 'source' | 'sourceEventId'>,
  isLoading = false,
): boolean => !isSharedStorage || (
  !isLoading && Boolean(selectedCalendarEventId)
  && loadedSlate?.source === 'espn' && loadedSlate.sourceEventId === selectedCalendarEventId
);

export const getDefaultTournamentCalendarEventId = (
  events: TournamentCalendarEvent[],
  savedEventId?: string,
): string | undefined => {
  const savedEvent = savedEventId ? events.find((event) => event.sourceEventId === savedEventId) : undefined;
  if (savedEvent?.status === 'current') return savedEvent.sourceEventId;

  return (
    events.find((event) => event.status === 'current')?.sourceEventId ??
    [...events].reverse().find((event) => event.status === 'past')?.sourceEventId ??
    savedEvent?.sourceEventId ??
    events.find((event) => event.status === 'upcoming')?.sourceEventId
  );
};
