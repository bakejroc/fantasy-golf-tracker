import { describe, expect, it } from 'vitest';
import type { TournamentCalendarEvent } from '../data/types';
import { buildReplaceSlateConfirmation, canWriteSharedTournamentSlate, filterTournamentCalendarEvents, getDefaultTournamentCalendarEventId } from './slateManager';

const events: TournamentCalendarEvent[] = [
  {
    source: 'espn',
    sourceEventId: '401811948',
    name: 'THE CJ CUP Byron Nelson',
    startsAt: '2026-05-21T07:00Z',
    endsAt: '2026-05-24T07:00Z',
    status: 'past',
  },
  {
    source: 'espn',
    sourceEventId: '401811949',
    name: 'Charles Schwab Challenge',
    startsAt: '2026-05-28T07:00Z',
    endsAt: '2026-05-31T07:00Z',
    status: 'current',
  },
  {
    source: 'espn',
    sourceEventId: '401811950',
    name: 'The Memorial Tournament pres. by Workday',
    startsAt: '2026-06-04T07:00Z',
    endsAt: '2026-06-07T07:00Z',
    status: 'upcoming',
  },
];

const betweenWeekEvents: TournamentCalendarEvent[] = [
  { ...events[0] },
  { ...events[1], status: 'past' },
  { ...events[2] },
];

describe('slate manager helpers', () => {
  it('filters tournament events by status and search query', () => {
    expect(filterTournamentCalendarEvents(events, 'cj cup', 'past').map((event) => event.sourceEventId)).toEqual(['401811948']);
    expect(filterTournamentCalendarEvents(events, '401811949', 'all').map((event) => event.name)).toEqual(['Charles Schwab Challenge']);
  });

  it('builds an explicit shared replace confirmation message', () => {
    expect(buildReplaceSlateConfirmation('Charles Schwab Challenge')).toContain('Sheet 2 exposures and outright positions');
  });

  it('requires a selected tournament before writing shared slates', () => {
    expect(canWriteSharedTournamentSlate(true, undefined)).toBe(false);
    const selected = { source: 'espn' as const, sourceEventId: '401811949' };
    expect(canWriteSharedTournamentSlate(true, '401811949')).toBe(false);
    expect(canWriteSharedTournamentSlate(true, '401811949', { ...selected, sourceEventId: 'previous-event' })).toBe(false);
    expect(canWriteSharedTournamentSlate(true, '401811949', { ...selected, source: 'mock' })).toBe(false);
    expect(canWriteSharedTournamentSlate(true, '401811949', selected, true)).toBe(false);
    expect(canWriteSharedTournamentSlate(true, '401811949', selected)).toBe(true);
    expect(canWriteSharedTournamentSlate(false, undefined)).toBe(true);
  });

  it('defaults to the current tournament instead of a saved past tournament', () => {
    expect(getDefaultTournamentCalendarEventId(events, '401811948')).toBe('401811949');
  });

  it('keeps a saved current tournament selection', () => {
    expect(getDefaultTournamentCalendarEventId(events, '401811949')).toBe('401811949');
  });

  it('prefers the most recent past event over next week when no event is current', () => {
    expect(getDefaultTournamentCalendarEventId(betweenWeekEvents, '401811950')).toBe('401811949');
  });
});
