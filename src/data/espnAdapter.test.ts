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
});
