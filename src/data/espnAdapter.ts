import type { EspnCalendarEvent, EspnCompetition, EspnCompetitor, EspnEvent, EspnHoleScore, EspnRoundScore, EspnScoreboardResponse } from './espnTypes';
import type { HoleResult, Player, PlayerStatus, RoundResult, Tournament, TournamentCalendarEvent, TournamentCalendarStatus } from './types';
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

const parseDate = (value?: string): number | undefined => {
  if (!value) return undefined;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

export const getEspnDateParam = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 10).replace(/-/g, '');
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

const getCalendarStatus = (event: Pick<TournamentCalendarEvent, 'startsAt' | 'endsAt'>, fetchedAt: string): TournamentCalendarStatus => {
  const now = parseDate(fetchedAt) ?? Date.now();
  const startsAt = parseDate(event.startsAt);
  const endsAt = parseDate(event.endsAt);

  if (startsAt && now < startsAt) return 'upcoming';
  // Calendar endDate often points at the morning of the final round.
  if (endsAt && now >= (Math.floor(endsAt / 86400000) + 1) * 86400000) return 'past';
  return 'current';
};

const getTournamentStatus = (event: EspnEvent, competition: EspnCompetition, fetchedAt: string): Tournament['status'] => {
  const now = parseDate(fetchedAt) ?? Date.now();
  const state = competition.status?.type ?? event.status?.type;
  if (state?.completed || state?.state === 'post') return 'complete';
  if (state?.state === 'in') return 'live';
  if (state?.state === 'pre') return 'scheduled';
  const startsAt = parseDate(event.date ?? competition.date);
  const endsAt = parseDate(event.endDate ?? competition.endDate);

  if (startsAt && now < startsAt) return 'scheduled';
  if (endsAt && now > endsAt) return 'complete';
  return 'live';
};

const getStatus = (competitor: EspnCompetitor, rounds: RoundResult[], tournamentStatus: Tournament['status']): PlayerStatus => {
  const score = competitor.score?.trim().toUpperCase();
  if (score === 'WD' || score === 'DQ' || score === 'DSQ') return 'withdrawn';
  if (score === 'CUT') return 'missed-cut';
  if (tournamentStatus === 'scheduled') return 'scheduled';

  if (tournamentStatus === 'complete') return 'made-cut';

  const hasStarted = rounds.some((round) => round.holes.length > 0 || Number.isFinite(round.totalStrokes) || Number.isFinite(round.scoreToPar));
  if (!hasStarted && parseScoreToPar(competitor.score) === undefined) return 'scheduled';
  const latestRound = [...rounds].reverse().find(hasRoundSummary);
  if (latestRound?.holes.length === 18 || (latestRound?.holes.length === 0 && Number.isFinite(latestRound.totalStrokes))) {
    return 'round-complete';
  }
  return 'active';
};

const getRoundStatus = (status: PlayerStatus, thru: number | 'F'): Player['roundStatus'] => {
  if (status === 'scheduled') return 'scheduled';
  if (status === 'active') return 'live';
  if (status === 'round-complete' || thru === 'F') return 'complete';
  return undefined;
};

const parseStartTee = (value?: number): 1 | 10 | undefined => (value === 1 || value === 10 ? value : undefined);

const hasRoundSummary = (round?: RoundResult): boolean =>
  Boolean(round && (round.holes.length > 0 || Number.isFinite(round.totalStrokes) || Number.isFinite(round.scoreToPar)));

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
      .filter((hole) => hole.hole > 0 && hole.hole <= 18),
  };
};

const normalizeCompetitor = (competitor: EspnCompetitor, tournamentStatus: Tournament['status']): Player | undefined => {
  const name = competitor.athlete?.displayName ?? competitor.athlete?.fullName;
  if (!name) return undefined;

  const rounds = (competitor.linescores ?? [])
    .filter((round) => round.period !== undefined && round.period >= 1 && round.period <= 4)
    .map(normalizeRound);
  const espnId = competitor.athlete?.id ?? competitor.id;
  const latestRound = [...rounds].reverse().find(hasRoundSummary);
  const thru = latestRound?.holes.length === 18 || (latestRound?.holes.length === 0 && Number.isFinite(latestRound.totalStrokes))
    ? 'F'
    : latestRound?.holes.length ?? 0;
  const status = getStatus(competitor, rounds, tournamentStatus);

  return {
    id: slugifyName(name),
    name,
    country: competitor.athlete?.flag?.alt ?? 'Unknown',
    sourceIds: espnId ? { espn: espnId } : undefined,
    aliases: competitor.athlete?.shortName ? [competitor.athlete.shortName] : undefined,
    position: status === 'scheduled' ? undefined : competitor.order,
    scoreToPar: parseScoreToPar(competitor.score),
    thru,
    status,
    teeTime: competitor.teeTimeDisplay ?? competitor.teeTime,
    startTee: parseStartTee(competitor.startTee ?? competitor.startHole),
    groupId: competitor.groupId ?? competitor.group?.id,
    roundStatus: getRoundStatus(status, thru),
    rounds,
  };
};

export const normalizeEspnCalendar = (payload: EspnScoreboardResponse, fetchedAt: string, seasonYear = new Date(fetchedAt).getUTCFullYear()): TournamentCalendarEvent[] => {
  const calendar = payload.leagues?.flatMap((league) => league.calendar ?? []) ?? [];

  return calendar
    .map((event: EspnCalendarEvent): TournamentCalendarEvent | undefined => {
      if (!event.id || !event.label || !event.startDate) return undefined;
      const year = new Date(event.startDate).getUTCFullYear();
      if (year !== seasonYear) return undefined;

      const normalizedEvent = {
        source: 'espn' as const,
        sourceEventId: event.id,
        name: event.label,
        startsAt: event.startDate,
        endsAt: event.endDate,
        status: 'upcoming' as TournamentCalendarStatus,
      };

      return {
        ...normalizedEvent,
        status: getCalendarStatus(normalizedEvent, fetchedAt),
      };
    })
    .filter((event): event is TournamentCalendarEvent => Boolean(event))
    .sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt));
};

export const tournamentFromCalendarEvent = (event: TournamentCalendarEvent, fetchedAt: string): Tournament => ({
  id: event.sourceEventId,
  name: event.name,
  course: 'Leaderboard unavailable',
  location: 'ESPN PGA calendar',
  currentRound: 1,
  status: event.status === 'past' ? 'complete' : event.status === 'upcoming' ? 'scheduled' : 'live',
  startsAt: event.startsAt,
  updatedAt: fetchedAt,
  players: [],
});

export const normalizeEspnScoreboard = (payload: EspnScoreboardResponse, fetchedAt: string, targetEventId?: string): Tournament => {
  const event = targetEventId ? payload.events?.find((candidate) => candidate.id === targetEventId) : payload.events?.[0];
  const competition = event?.competitions?.[0];

  if (!event || !competition) {
    throw new Error('ESPN response did not include a golf event leaderboard.');
  }
  const tournamentStatus = getTournamentStatus(event, competition, fetchedAt);

  const players = (competition.competitors ?? [])
    .map((competitor) => normalizeCompetitor(competitor, tournamentStatus))
    .filter((player): player is Player => Boolean(player));

  // ESPN order is a row number. Preserve the final playoff winner when totals tie.
  const positions = new Map<number, number>();
  const counts = new Map<string, number>();
  for (const player of players) counts.set(player.id, (counts.get(player.id) ?? 0) + 1);
  // A shared name must not silently route scores to the last player in the field.
  for (const [index, player] of players.entries()) {
    if ((counts.get(player.id) ?? 0) > 1) player.id += '-' + (player.sourceIds?.espn ?? index);
  }
  for (const player of [...players].sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity))) {
    if (player.status === 'missed-cut' || player.status === 'withdrawn') {
      player.position = undefined;
      continue;
    }
    if (!player.position || player.scoreToPar === undefined) continue;
    if (tournamentStatus === 'complete' && player.position === 1) continue;
    const rank = positions.get(player.scoreToPar) ?? player.position;
    positions.set(player.scoreToPar, rank);
    player.position = rank;
  }

  if (players.length === 0 && tournamentStatus !== 'scheduled') {
    throw new Error('ESPN response did not include any leaderboard players.');
  }

  return {
    id: event.id ?? competition.id ?? 'espn-pga-current',
    name: event.name ?? event.shortName ?? 'ESPN PGA Leaderboard',
    course: 'ESPN PGA leaderboard',
    location: 'Live PGA Tour data',
    currentRound: competition.status?.period || Math.max(1, ...players.flatMap((player) => player.rounds.map((round) => round.round))),
    status: tournamentStatus,
    startsAt: event.date ?? competition.date ?? payload.day?.date ?? fetchedAt,
    updatedAt: fetchedAt,
    players,
  };
};
