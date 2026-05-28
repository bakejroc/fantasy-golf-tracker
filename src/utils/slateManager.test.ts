import { describe, expect, it } from 'vitest';
import type { TournamentCalendarEvent } from '../data/types';
import { buildReplaceSlateConfirmation, canWriteSharedTournamentSlate, filterTournamentCalendarEvents } from './slateManager';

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
];

describe('slate manager helpers', () => {
  it('filters tournament events by status and search query', () => {
    expect(filterTournamentCalendarEvents(events, 'cj cup', 'past').map((event) => event.sourceEventId)).toEqual(['401811948']);
    expect(filterTournamentCalendarEvents(events, '401811949', 'all').map((event) => event.name)).toEqual(['Charles Schwab Challenge']);
  });

  it('builds an explicit shared replace confirmation message', () => {
    expect(buildReplaceSlateConfirmation('Charles Schwab Challenge')).toContain('teams, Sheet 2 exposures, and outright positions');
  });

  it('requires a selected tournament before writing shared slates', () => {
    expect(canWriteSharedTournamentSlate(true, undefined)).toBe(false);
    expect(canWriteSharedTournamentSlate(true, '401811949')).toBe(true);
    expect(canWriteSharedTournamentSlate(false, undefined)).toBe(true);
  });
});
