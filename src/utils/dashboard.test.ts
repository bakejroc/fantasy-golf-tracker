import { describe, expect, it } from 'vitest';
import type { Player, TeamSummary } from '../data/types';
import { getPlayerLeaderboardRows, getTopTeams, getUnmatchedCount } from './dashboard';

const player = (id: string, position: number, scoreToPar: number): Player => ({
  id,
  name: id,
  country: 'USA',
  position,
  scoreToPar,
  thru: 'F',
  status: 'active',
  rounds: [],
});

describe('dashboard helpers', () => {
  it('sorts individual leaderboard rows by position and score', () => {
    const players = [player('b', 2, -5), player('a', 1, -7)];

    expect(getPlayerLeaderboardRows(players, 'position').map((row) => row.player.id)).toEqual(['a', 'b']);
    expect(getPlayerLeaderboardRows(players, 'score').map((row) => row.player.id)).toEqual(['a', 'b']);
  });

  it('selects top teams and counts unmatched roster slots', () => {
    const summaries = [
      { team: { id: '1', name: 'A', manager: 'A', golferIds: [], createdAt: '', updatedAt: '' }, matchedGolferIds: [], unmatchedRosterIds: ['x'], totalPoints: 10, scheduledCount: 0, activeCount: 0, madeCutCount: 0, missedCutCount: 0, withdrawnCount: 0 },
      { team: { id: '2', name: 'B', manager: 'B', golferIds: [], createdAt: '', updatedAt: '' }, matchedGolferIds: [], unmatchedRosterIds: ['y', 'z'], totalPoints: 8, scheduledCount: 0, activeCount: 0, madeCutCount: 0, missedCutCount: 0, withdrawnCount: 0 },
    ] satisfies TeamSummary[];

    expect(getTopTeams(summaries, 1)).toHaveLength(1);
    expect(getUnmatchedCount(summaries)).toBe(3);
  });
});
