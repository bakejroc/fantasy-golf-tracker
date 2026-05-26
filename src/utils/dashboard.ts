import type { Player, TeamSummary, Tournament } from '../data/types';
import { scorePlayerDraftKings } from '../scoring/draftKings';

export type PlayerSortKey = 'position' | 'score' | 'dkPoints' | 'status' | 'name';

export interface PlayerLeaderboardRow {
  player: Player;
  dkPoints: number;
}

const safePosition = (player: Player): number => player.position ?? 999;
const safeScore = (player: Player): number => player.scoreToPar ?? 999;

export const getPlayerLeaderboardRows = (
  players: Player[],
  sortKey: PlayerSortKey = 'position',
  tournamentStatus: Tournament['status'] = 'live',
): PlayerLeaderboardRow[] =>
  players
    .map((player) => ({
      player,
      dkPoints: scorePlayerDraftKings(player, tournamentStatus).total,
    }))
    .sort((left, right) => {
      if (sortKey === 'dkPoints') return right.dkPoints - left.dkPoints;
      if (sortKey === 'score') return safeScore(left.player) - safeScore(right.player);
      if (sortKey === 'status') return left.player.status.localeCompare(right.player.status);
      if (sortKey === 'name') return left.player.name.localeCompare(right.player.name);
      return safePosition(left.player) - safePosition(right.player);
    });

export const getTopTeams = (summaries: TeamSummary[], count: number): TeamSummary[] => summaries.slice(0, count);

export const getUnmatchedCount = (summaries: TeamSummary[]): number =>
  summaries.reduce((total, summary) => total + summary.unmatchedRosterIds.length, 0);
