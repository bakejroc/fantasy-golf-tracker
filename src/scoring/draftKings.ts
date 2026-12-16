import type { FantasyTeam, Player, Tournament } from '../data/types';

export interface PlayerScoreBreakdown {
  playerId: string;
  playerName: string;
  total: number;
  holePoints: number;
  placementPoints: number;
  placementPointsStatus: 'none' | 'projected' | 'final';
  streakBonus: number;
  bogeyFreeBonus: number;
  allRoundsUnder70Bonus: number;
  holeInOneBonus: number;
}

const holePoints = (par: number, strokes?: number): number => {
  if (!Number.isFinite(strokes)) return 0;
  const scoreToPar = (strokes as number) - par;
  if (scoreToPar <= -3) return 13;
  if (scoreToPar === -2) return 8;
  if (scoreToPar === -1) return 3;
  if (scoreToPar === 0) return 0.5;
  if (scoreToPar === 1) return -0.5;
  return -1;
};

export const getPlacementPoints = (position?: number): number => {
  if (!position || position < 1) return 0;
  if (position === 1) return 30;
  if (position === 2) return 20;
  if (position === 3) return 18;
  if (position === 4) return 16;
  if (position === 5) return 14;
  if (position === 6) return 12;
  if (position === 7) return 10;
  if (position === 8) return 9;
  if (position === 9) return 8;
  if (position === 10) return 7;
  if (position <= 15) return 6;
  if (position <= 20) return 5;
  if (position <= 25) return 4;
  if (position <= 30) return 3;
  if (position <= 40) return 2;
  if (position <= 50) return 1;
  return 0;
};

const isBirdieOrBetter = (par: number, strokes?: number): boolean =>
  Number.isFinite(strokes) && (strokes as number) - par <= -1;

// Classic awards at most one streak bonus per round.
const countThreeBirdieStreaks = (player: Player): number =>
  player.rounds.filter((round) => {
    let run = 0;
    return round.holes.some((hole, index) => {
      if (index && hole.hole !== round.holes[index - 1].hole % 18 + 1) run = 0;
      run = isBirdieOrBetter(hole.par, hole.strokes) ? run + 1 : 0;
      return run >= 3;
    });
  }).length;

const isBogeyFreeRound = (player: Player): number =>
  player.rounds.filter(
    (round) =>
      round.holes.length === 18 &&
      round.holes.every((hole) => Number.isFinite(hole.strokes) && (hole.strokes as number) <= hole.par),
  ).length;

const hasAllFourRoundsUnder70 = (player: Player): boolean =>
  player.rounds.length >= 4 &&
  player.rounds.slice(0, 4).every((round) => Number.isFinite(round.totalStrokes) && (round.totalStrokes as number) < 70 && (round.holes.length === 18 || (round.holes.length === 0 && player.thru === 'F')));

export const scorePlayerDraftKings = (player: Player, tournamentStatus: Tournament['status'] = 'live'): PlayerScoreBreakdown => {
  if (player.status === 'scheduled') {
    return {
      playerId: player.id,
      playerName: player.name,
      total: 0,
      holePoints: 0,
      placementPoints: 0,
      placementPointsStatus: 'none',
      streakBonus: 0,
      bogeyFreeBonus: 0,
      allRoundsUnder70Bonus: 0,
      holeInOneBonus: 0,
    };
  }

  const scoredHoles = player.rounds.flatMap((round) => round.holes);
  const holeScore = scoredHoles.reduce((total, hole) => total + holePoints(hole.par, hole.strokes), 0);
  const placementPoints = player.status === 'withdrawn' || player.status === 'missed-cut' ? 0 : getPlacementPoints(player.position);
  const placementPointsStatus =
    placementPoints === 0 ? 'none' : tournamentStatus === 'complete' ? 'final' : 'projected';
  const streakBonus = countThreeBirdieStreaks(player) * 3;
  const bogeyFreeBonus = isBogeyFreeRound(player) * 3;
  const allRoundsUnder70Bonus = hasAllFourRoundsUnder70(player) ? 5 : 0;
  const holeInOneBonus = scoredHoles.filter((hole) => hole.isHoleInOne).length * 5;
  const total = holeScore + placementPoints + streakBonus + bogeyFreeBonus + allRoundsUnder70Bonus + holeInOneBonus;

  return {
    playerId: player.id,
    playerName: player.name,
    total,
    holePoints: holeScore,
    placementPoints,
    placementPointsStatus,
    streakBonus,
    bogeyFreeBonus,
    allRoundsUnder70Bonus,
    holeInOneBonus,
  };
};

export const scoreTeamDraftKings = (team: FantasyTeam, tournament: Tournament): PlayerScoreBreakdown[] => {
  const playersById = new Map(tournament.players.map((player) => [player.id, player]));
  return team.golferIds
    .map((playerId) => playersById.get(playerId))
    .filter((player): player is Player => Boolean(player))
    .map((player) => scorePlayerDraftKings(player, tournament.status));
};

export const getTeamTotalDraftKings = (team: FantasyTeam, tournament: Tournament): number =>
  scoreTeamDraftKings(team, tournament).reduce((total, player) => total + player.total, 0);
