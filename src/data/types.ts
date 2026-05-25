export type PlayerStatus = 'active' | 'made-cut' | 'missed-cut' | 'withdrawn';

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

export interface RawTournamentSource {
  source: DataSourceName;
  fetchedAt: string;
  payload: unknown;
}

export interface TournamentSource {
  name: DataSourceName;
  description: string;
  fetchTournament: () => Promise<Tournament>;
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
  activeCount: number;
  madeCutCount: number;
  missedCutCount: number;
  withdrawnCount: number;
}

export interface OutrightPosition {
  playerName: string;
  backStake: number;
  priceTaken: number;
  netResult: number;
}
