import type { EspnCompetitor, EspnHoleScore, EspnRoundScore, EspnScoreboardResponse } from './espnTypes';
import type { HoleResult, Player, PlayerStatus, RoundResult, Tournament } from './types';
import { slugifyName } from '../utils/playerMatching';

export const ESPN_SCOREBOARD_URL = 'https://site.api.espn.com/apis/site/v2/sports/golf/pga/scoreboard';
export const ESPN_PROXY_URL = '/.netlify/functions/espnLeaderboard';

const parseScoreToPar = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().toUpperCase();
  if (trimmed === 'E') return 0;
  if (trimmed === '' || trimmed === '--' || trimmed === 'CUT' || trimmed === 'WD') return undefined;
  const parsed = Number(trimmed.replace('+', ''));
  return Number.isFinite(parsed) ? parsed : undefined;
};

const getStatus = (competitor: EspnCompetitor, rounds: RoundResult[]): PlayerStatus => {
  const score = competitor.score?.trim().toUpperCase();
  if (score === 'WD') return 'withdrawn';
  if (score === 'CUT') return 'missed-cut';

  const latestRound = [...rounds].reverse().find((round) => round.holes.length > 0);
  if (latestRound && latestRound.holes.length < 18) return 'active';
  return rounds.length >= 2 ? 'made-cut' : 'active';
};

const inferHolePar = (hole: EspnHoleScore): number => {
  const strokes = hole.value;
  const scoreToPar = parseScoreToPar(hole.scoreType?.displayValue);
  if (Number.isFinite(strokes) && Number.isFinite(scoreToPar)) {
    return (strokes as number) - (scoreToPar as number);
  }
  return 4;
};

const normalizeHole = (round: number, hole: EspnHoleScore): HoleResult => ({
  round,
  hole: hole.period ?? 0,
  par: inferHolePar(hole),
  strokes: Number.isFinite(hole.value) ? hole.value : undefined,
  isHoleInOne: hole.value === 1,
});

const normalizeRound = (round: EspnRoundScore): RoundResult => {
  const roundNumber = round.period ?? 0;
  return {
    round: roundNumber,
    scoreToPar: parseScoreToPar(round.displayValue),
    totalStrokes: Number.isFinite(round.value) ? round.value : undefined,
    holes: (round.linescores ?? [])
      .map((hole) => normalizeHole(roundNumber, hole))
      .filter((hole) => hole.hole > 0)
      .sort((left, right) => left.hole - right.hole),
  };
};

const normalizeCompetitor = (competitor: EspnCompetitor): Player | undefined => {
  const name = competitor.athlete?.displayName ?? competitor.athlete?.fullName;
  if (!name) return undefined;

  const rounds = (competitor.linescores ?? [])
    .filter((round) => Number.isFinite(round.period))
    .map(normalizeRound);
  const espnId = competitor.athlete?.id ?? competitor.id;
  const latestRound = rounds[rounds.length - 1];

  return {
    id: slugifyName(name),
    name,
    country: competitor.athlete?.flag?.alt ?? 'Unknown',
    sourceIds: espnId ? { espn: espnId } : undefined,
    aliases: competitor.athlete?.shortName ? [competitor.athlete.shortName] : undefined,
    position: competitor.order,
    scoreToPar: parseScoreToPar(competitor.score),
    thru: latestRound?.holes.length === 18 ? 'F' : latestRound?.holes.length ?? 0,
    status: getStatus(competitor, rounds),
    rounds,
  };
};

export const normalizeEspnScoreboard = (payload: EspnScoreboardResponse, fetchedAt: string): Tournament => {
  const event = payload.events?.[0];
  const competition = event?.competitions?.[0];

  if (!event || !competition) {
    throw new Error('ESPN response did not include a golf event leaderboard.');
  }

  const players = (competition.competitors ?? [])
    .map(normalizeCompetitor)
    .filter((player): player is Player => Boolean(player));

  if (players.length === 0) {
    throw new Error('ESPN response did not include any leaderboard players.');
  }

  return {
    id: event.id ?? competition.id ?? 'espn-pga-current',
    name: event.name ?? event.shortName ?? 'ESPN PGA Leaderboard',
    course: 'ESPN PGA leaderboard',
    location: 'Live PGA Tour data',
    currentRound: Math.max(1, ...players.flatMap((player) => player.rounds.map((round) => round.round))),
    status: 'live',
    startsAt: event.date ?? competition.date ?? payload.day?.date ?? fetchedAt,
    updatedAt: fetchedAt,
    players,
  };
};
