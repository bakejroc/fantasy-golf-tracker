import { describe, expect, it } from 'vitest';
import fixture from './fixtures/espnScoreboardFixture.json';
import { normalizeEspnScoreboard } from './espnAdapter';
import type { EspnScoreboardResponse } from './espnTypes';

describe('ESPN leaderboard normalization', () => {
  const tournament = normalizeEspnScoreboard(fixture as EspnScoreboardResponse, '2026-05-23T12:00:00.000Z');

  it('normalizes an ESPN event into the internal tournament shape', () => {
    expect(tournament.id).toBe('401811948');
    expect(tournament.name).toBe('THE CJ CUP Byron Nelson');
    expect(tournament.players).toHaveLength(4);
    expect(tournament.currentRound).toBe(3);
  });

  it('normalizes ESPN competitors into stable internal players', () => {
    const player = tournament.players[0];

    expect(player.id).toBe('si-woo-kim');
    expect(player.sourceIds?.espn).toBe('7081');
    expect(player.country).toBe('South Korea');
    expect(player.scoreToPar).toBe(-19);
    expect(player.status).toBe('active');
  });

  it('infers hole par from strokes and ESPN score type', () => {
    const player = tournament.players[0];
    const birdie = player.rounds[0].holes[1];

    expect(birdie.strokes).toBe(3);
    expect(birdie.par).toBe(4);
  });

  it('maps CUT and WD statuses safely', () => {
    expect(tournament.players.find((player) => player.id === 'zach-bauchou')?.status).toBe('missed-cut');
    expect(tournament.players.find((player) => player.id === 'lucas-glover')?.status).toBe('withdrawn');
  });

  it('maps future tournaments and not-started players as scheduled', () => {
    const scheduledTournament = normalizeEspnScoreboard(
      {
        events: [
          {
            id: '401-test',
            name: 'Future Invitational',
            date: '2026-06-01T12:00:00.000Z',
            competitions: [
              {
                id: '401-test',
                competitors: [
                  {
                    id: '1',
                    order: 1,
                    score: '--',
                    teeTime: '8:10 AM',
                    startTee: 10,
                    athlete: { id: '1', displayName: 'Future Player', flag: { alt: 'USA' } },
                    linescores: [],
                  },
                ],
              },
            ],
          },
        ],
      },
      '2026-05-31T12:00:00.000Z',
    );

    expect(scheduledTournament.status).toBe('scheduled');
    expect(scheduledTournament.players[0]).toMatchObject({
      status: 'scheduled',
      position: undefined,
      teeTime: '8:10 AM',
      startTee: 10,
      roundStatus: 'scheduled',
    });
  });

  it('treats completed round summaries as round complete before the cut', () => {
    const liveTournament = normalizeEspnScoreboard(
      {
        events: [
          {
            id: '401-live',
            name: 'Live Invitational',
            date: '2026-05-28T08:00:00.000Z',
            endDate: '2026-05-31T20:00:00.000Z',
            competitions: [
              {
                id: '401-live',
                competitors: [
                  {
                    id: '2',
                    order: 1,
                    score: '-6',
                    athlete: { id: '2', displayName: 'Round Done', flag: { alt: 'USA' } },
                    linescores: [{ value: 66, displayValue: '-6', period: 1, linescores: [] }],
                  },
                ],
              },
            ],
          },
        ],
      },
      '2026-05-28T18:00:00.000Z',
    );

    expect(liveTournament.players[0]).toMatchObject({
      status: 'round-complete',
      thru: 'F',
    });
    expect(liveTournament.players[0].rounds[0].totalStrokes).toBe(66);
  });
});
