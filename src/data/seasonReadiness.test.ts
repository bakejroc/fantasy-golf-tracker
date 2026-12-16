import { expect, it, vi } from 'vitest';
import { normalizeEspnCalendar, normalizeEspnScoreboard } from './espnAdapter';
import { scorePlayerDraftKings } from '../scoring/draftKings';
import { matchRosterIdToPlayer } from '../utils/playerMatching';
import { parseLineupRows } from '../importing/lineupImport';
import { createSupabaseRepository } from '../storage/supabaseRepository';
import { ACTIVE_COMPETITION_ID, ACTIVE_COMPETITION_SLUG } from '../storage/slateHelpers';

const time = '2027-01-24T16:00:00Z';
const board = (state: string, scores: string[], holes: number[] = []) =>
  normalizeEspnScoreboard(
    {
      events: [
        {
          id: 'a',
          endDate: '2027-01-24T08:00:00Z',
          competitions: [
            {
              status: { type: { state }, period: 4 },
              competitors: scores.map((score, i) => ({
                order: i + 1,
                athlete: { displayName: 'Player ' + i },
                score,
                linescores: [
                  { period: 1, linescores: holes.map((period) => ({ period, value: 3, scoreType: { displayValue: '-1' } })) },
                ],
              })),
            },
          ],
        },
      ],
    },
    time,
  );

it('scores tied positions equally and respects a final playoff winner', () => {
  const scores = ['-13', '-13', '-11', '-11', '-11', '-9', 'CUT', 'WD'];
  const live = board('in', scores);
  expect(live.status).toBe('live');
  expect(live.players.map((p) => p.position)).toEqual([1, 1, 3, 3, 3, 6, undefined, undefined]);
  const final = board('post', scores);
  expect(final.players.map((p) => scorePlayerDraftKings(p, 'complete').placementPoints)).toEqual([30, 20, 18, 18, 18, 12, 0, 0]);
});

it('keeps the calendar active through the last day and accepts a scheduled empty field', () => {
  const events = normalizeEspnCalendar(
    {
      leagues: [
        {
          calendar: [
            {
              id: 'a',
              label: 'Opener',
              startDate: '2027-01-21T08:00Z',
              endDate: '2027-01-24T08:00Z',
            },
          ],
        },
      ],
    },
    time,
  );
  expect(events[0].status).toBe('current');
  expect(board('pre', [])).toMatchObject({ status: 'scheduled', players: [] });
  expect(() => board('in', [])).toThrow(/players/);
});

it('scores consecutive birdies across the turn in play order and breaks at missing holes', () => {
  const bonus = (holes: number[]) => scorePlayerDraftKings(board('in', ['-3'], holes).players[0]).streakBonus;
  expect(bonus([17, 18, 1])).toBe(3);
  expect(bonus([1, 2, 4])).toBe(0);
});

it('never gives a fourth-round bonus while the golfer is still playing', () => {
  const p = board('in', ['-9'], [1, 2, 3]).players[0];
  p.rounds = [1, 2, 3, 4].map((round) => ({
    round,
    totalStrokes: round === 4 ? 12 : 68,
    holes: round === 4 ? p.rounds[0].holes : [],
  }));
  expect(scorePlayerDraftKings(p).allRoundsUnder70Bonus).toBe(0);
});

it('keeps namesakes separate and requires an unambiguous match', () => {
  const { players } = normalizeEspnScoreboard(
    {
      events: [
        {
          competitions: [
            {
              competitors: ['10', '20'].map((id) => ({ athlete: { id, displayName: 'Alex Green' }, score: 'E' })),
            },
          ],
        },
      ],
    },
    time,
  );
  expect(players[0].id).not.toEqual(players[1].id);
  expect(matchRosterIdToPlayer('Alex Green', players).matchType).toBe('unmatched');
  expect(matchRosterIdToPlayer('espn:20', players, 'espn').player).toBe(players[1]);
});

it('cleans DraftKings IDs before validating a lineup for repeated names', () => {
  const rows = parseLineupRows([
    ['Áberg (123)', 'Aberg', 'C', 'D', 'E', 'F'],
    ['A (234)', 'B', 'C', 'D', 'E', 'F'],
  ]);
  expect(rows.rows[0].warnings[0].code).toBe('duplicate-golfer');
  expect(rows.validLineups.map((l) => l.golfers)).toEqual([['A', 'B', 'C', 'D', 'E', 'F']]);
});

it.each([true, false])('only accepts a first-use conflict when the exact competition exists (%s)', async (exists) => {
  const lookup = {
    eq: vi.fn().mockReturnThis(),
    maybeSingle: async () => ({ data: exists ? { id: ACTIVE_COMPETITION_ID } : null, error: null }),
  };
  const writes = vi.fn(async () => ({ error: null }));
  const client = {
    from: (table: string) =>
      table === 'competitions'
        ? {
            upsert: async () => ({ error: { code: '23505', message: 'Duplicate slug' } }),
            select: () => lookup,
          }
        : { upsert: writes },
  };
  const repo = createSupabaseRepository(client as unknown as Parameters<typeof createSupabaseRepository>[0]);
  const result = repo.ensureSlateForCalendarEvent(
    {
      source: 'espn',
      sourceEventId: '123',
      name: 'Test',
      startsAt: time,
      status: 'upcoming',
    },
    'espn',
  );
  if (exists) await expect(result).resolves.toMatchObject({ id: 'slate-espn-123' });
  else await expect(result).rejects.toThrow(/Duplicate slug/);
  expect(lookup.eq.mock.calls).toEqual([
    ['id', ACTIVE_COMPETITION_ID],
    ['slug', ACTIVE_COMPETITION_SLUG],
  ]);
  expect(writes).toHaveBeenCalledTimes(exists ? 2 : 0);
});
