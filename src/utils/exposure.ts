import type { Player, TeamSummary } from '../data/types';
import { scorePlayerDraftKings } from '../scoring/draftKings';

export interface PlayerExposureRow {
  player: Player;
  teamCount: number;
  ourExposure: number;
  fieldExposure?: number;
  leverage?: number;
  dkPoints: number;
}

export interface ExposurePulse {
  selectionsTracked: number;
  matchedSelections: number;
  matchedPercent: number;
  unmatchedSelections: number;
  highestExposure?: PlayerExposureRow;
  cutPressureCount: number;
}

const roundPercent = (value: number): number => Math.round(value);

export const getPlayerExposureRows = (
  players: Player[],
  summaries: TeamSummary[],
  fieldExposureByPlayerId: Record<string, number> = {},
): PlayerExposureRow[] => {
  const teamCount = summaries.length;
  const exposureCounts = new Map<string, number>();

  for (const summary of summaries) {
    const uniquePlayerIds = new Set(summary.matchedGolferIds);
    for (const playerId of uniquePlayerIds) {
      exposureCounts.set(playerId, (exposureCounts.get(playerId) ?? 0) + 1);
    }
  }

  return players
    .map((player) => {
      const exposedTeamCount = exposureCounts.get(player.id) ?? 0;
      const ourExposure = teamCount === 0 ? 0 : roundPercent((exposedTeamCount / teamCount) * 100);
      const fieldExposure = fieldExposureByPlayerId[player.id];
      return {
        player,
        teamCount: exposedTeamCount,
        ourExposure,
        fieldExposure,
        leverage: fieldExposure === undefined ? undefined : ourExposure - fieldExposure,
        dkPoints: scorePlayerDraftKings(player).total,
      };
    })
    .filter((row) => row.teamCount > 0)
    .sort((left, right) => right.ourExposure - left.ourExposure || right.dkPoints - left.dkPoints);
};

export const getExposurePulse = (players: Player[], summaries: TeamSummary[]): ExposurePulse => {
  const uniqueRosterIds = new Set(summaries.flatMap((summary) => summary.team.golferIds));
  const uniqueMatchedIds = new Set(summaries.flatMap((summary) => summary.matchedGolferIds));
  const uniqueUnmatchedIds = new Set(summaries.flatMap((summary) => summary.unmatchedRosterIds));
  const selectionsTracked = uniqueRosterIds.size;
  const matchedSelections = uniqueMatchedIds.size;
  const unmatchedSelections = uniqueUnmatchedIds.size;
  const exposureRows = getPlayerExposureRows(players, summaries);
  const cutPressureCount = players.filter((player) => player.status === 'missed-cut' || player.status === 'withdrawn').length;

  return {
    selectionsTracked,
    matchedSelections,
    matchedPercent: selectionsTracked === 0 ? 0 : roundPercent((matchedSelections / selectionsTracked) * 100),
    unmatchedSelections,
    highestExposure: exposureRows[0],
    cutPressureCount,
  };
};
