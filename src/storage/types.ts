import type { DataSourceName, FantasyTeam, OutrightPosition, SlateExposure, Tournament, TournamentCalendarEvent } from '../data/types';

export type StorageMode = 'supabase' | 'localStorage';

export interface StorageStatus {
  mode: StorageMode;
  label: string;
  detail: string;
  isShared: boolean;
  error?: string;
}

export interface Competition {
  id: string;
  slug: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Slate {
  id: string;
  competitionId: string;
  name: string;
  isActive: boolean;
  source?: DataSourceName;
  sourceEventId?: string;
  tournamentName?: string;
  startsAt?: string;
  endsAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SlateOption {
  id: string;
  label: string;
  detail: string;
  isCurrent: boolean;
  source?: DataSourceName;
  sourceEventId?: string;
}

export interface TournamentSlate {
  id: string;
  competitionId: string;
  name: string;
  isActive: boolean;
  source: DataSourceName;
  sourceEventId: string;
  tournamentName: string;
  startsAt: string;
  endsAt?: string;
}

export interface Team {
  id: string;
  slateId: string;
  name: string;
  manager: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamPlayer {
  id: string;
  teamId: string;
  rosterId: string;
  sortOrder: number;
  createdAt: string;
}

export interface TeamRepository {
  status: StorageStatus;
  listSlates: () => Promise<SlateOption[]>;
  ensureSlateForTournament: (tournament: Tournament, source: DataSourceName) => Promise<SlateOption>;
  ensureSlateForCalendarEvent: (event: TournamentCalendarEvent, source: DataSourceName) => Promise<SlateOption>;
  loadTeams: (slateId?: string) => Promise<FantasyTeam[]>;
  saveTeams: (teams: FantasyTeam[], slateId?: string) => Promise<void>;
  loadSlateExtras: (slateId?: string) => Promise<SlateExtras>;
  saveSlateExtras: (extras: SlateExtras, slateId?: string) => Promise<void>;
  resetTeams: (slateId?: string) => Promise<FantasyTeam[]>;
}

export interface SlateExtras {
  exposures: SlateExposure[];
  outrightPositions: OutrightPosition[];
}
