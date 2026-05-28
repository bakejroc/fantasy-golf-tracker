import { describe, expect, it } from 'vitest';
import type { Tournament } from '../data/types';
import { calendarEventToSlateOption, createLegacySlateOption, createSlateIdForTournament, createSlateOptionLabel, getPreferredSlateId, tournamentToSlateOption } from './slateHelpers';

const tournament: Tournament = {
  id: '401703485',
  name: 'The Memorial Tournament',
  course: 'Muirfield Village',
  location: 'Ohio',
  currentRound: 1,
  status: 'live',
  startsAt: '2026-06-04T12:00:00.000Z',
  updatedAt: '2026-06-04T12:00:00.000Z',
  players: [],
};

describe('slate helpers', () => {
  it('derives stable slate ids from source event ids', () => {
    expect(createSlateIdForTournament('espn', '401703485')).toBe('slate-espn-401703485');
  });

  it('builds slate options from tournament metadata', () => {
    const option = tournamentToSlateOption(tournament, 'espn');

    expect(option).toMatchObject({
      id: 'slate-espn-401703485',
      label: 'The Memorial Tournament',
      source: 'espn',
      sourceEventId: '401703485',
      isCurrent: false,
    });
  });

  it('builds slate options from ESPN calendar metadata', () => {
    const option = calendarEventToSlateOption({
      source: 'espn',
      sourceEventId: '401811949',
      name: 'Charles Schwab Challenge',
      startsAt: '2026-05-28T07:00Z',
      endsAt: '2026-05-31T07:00Z',
      status: 'current',
    });

    expect(option).toMatchObject({
      id: 'slate-espn-401811949',
      label: 'Charles Schwab Challenge',
      source: 'espn',
      sourceEventId: '401811949',
    });
  });

  it('builds user-facing slate labels', () => {
    expect(createSlateOptionLabel({ label: 'Local Browser Slate', isCurrent: true })).toBe('Local Browser Slate');
    expect(createSlateOptionLabel({ label: 'The Memorial Tournament', source: 'espn', isCurrent: false })).toBe(
      'The Memorial Tournament (ESPN)',
    );
  });

  it('prefers tournament slates over the legacy fallback slate', () => {
    const tournamentOption = tournamentToSlateOption(tournament, 'espn');
    expect(getPreferredSlateId([createLegacySlateOption(), tournamentOption])).toBe(tournamentOption.id);
  });
});
