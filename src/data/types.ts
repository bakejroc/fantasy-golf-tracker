export type PlayerStatus = 'scheduled' | 'active' | 'round-complete' | 'made-cut' | 'missed-cut' | 'withdrawn';
export type RoundStatus = 'scheduled' | 'live' | 'complete';
export type TournamentCalendarStatus = 'past' | 'current' | 'upcoming';

export type DataSourceName = 'mock' | 'pga-tour' | 'espn';

export interface HoleResult {
  hole: number;
  par: number;
  strokes?: number;
  round: number;
  isHoleInOne?: boolean;
}

export interface RoundResult {
  round: number;
  scoreToPar?: number;
  totalStrokes?: number;
  holes: HoleResult[];
}

export interface Player {
  id: string;
  name: string;
  country: string;
  sourceIds?: Partial<Record<DataSourceName, string>>;
  aliases?: string[];
  position?: number;
  scoreToPar?: number;
  thru: number | 'F';
  status: PlayerStatus;
  teeTime?: string;
  startTee?: 1 | 10;
  groupId?: string;
  roundStatus?: RoundStatus;
  rounds: RoundResult[];
}

export interface Tournament {
  id: string;
  name: string;
  course: string;
  location: string;
  currentRound: number;
  status: 'scheduled' | 'live' | 'complete';
  startsAt: string;
  updatedAt: string;
  players: Player[];
}

export interface TournamentCalendarEvent {
  source: DataSourceName;
  sourceEventId: string;
  name: string;
  startsAt: string;
  endsAt?: string;
  status: TournamentCalendarStatus;
}

export interface RawTournamentSource {
  source: DataSourceName;
  fetchedAt: string;
  payload: unknown;
}

export interface TournamentSource {
  name: DataSourceName;
  description: string;
  fetchTournament: () => Promise<Tournament>;
  fetchCalendar?: () => Promise<TournamentCalendarEvent[]>;
  fetchTournamentForCalendarEvent?: (event: TournamentCalendarEvent) => Promise<Tournament>;
}

export interface FantasyTeam {
  id: string;
  name: string;
  manager: string;
  golferIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TeamSummary {
  team: FantasyTeam;
  matchedGolferIds: string[];
  unmatchedRosterIds: string[];
  totalPoints: number;
  scheduledCount: number;
  activeCount: number;
  madeCutCount: number;
  missedCutCount: number;
  withdrawnCount: number;
}

export interface OutrightPosition {
  playerName: string;
  backStake: number;
  priceTaken: number;
  grossReturn: number;
  netResult: number;
  sourceRowNumber?: number;
}

export interface SlateExposure {
  playerName: string;
  playerKey: string;
  ourExposure?: number;
  fieldExposure?: number;
  overUnder?: number;
  wave?: string;
  madeCutNote?: string;
  sourceRowNumber?: number;
}
