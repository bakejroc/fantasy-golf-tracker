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

export type SlateAuditAction =
  | 'workbook_append'
  | 'workbook_replace'
  | 'manual_team_create'
  | 'manual_team_update'
  | 'manual_team_delete'
  | 'golfer_add'
  | 'golfer_remove'
  | 'snapshot_restore';

export interface SlateAuditLog {
  id: string;
  slateId: string;
  action: SlateAuditAction;
  source: 'workbook' | 'manual' | 'snapshot';
  message: string;
  teamCount: number;
  uniquePlayerCount: number;
  exposureCount: number;
  outrightCount: number;
  createdAt: string;
}

export interface SlateAuditInput {
  action: SlateAuditAction;
  source: SlateAuditLog['source'];
  message: string;
  teams: FantasyTeam[];
  extras: SlateExtras;
}

export interface SlateSnapshot {
  id: string;
  slateId: string;
  reason: string;
  teamCount: number;
  uniquePlayerCount: number;
  exposureCount: number;
  outrightCount: number;
  createdAt: string;
}

export interface SlateSnapshotState {
  teams: FantasyTeam[];
  extras: SlateExtras;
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
  loadAuditLogs: (slateId?: string) => Promise<SlateAuditLog[]>;
  recordAuditLog: (input: SlateAuditInput, slateId?: string) => Promise<void>;
  createSlateSnapshot: (reason: string, slateId?: string) => Promise<SlateSnapshot>;
  loadSlateSnapshots: (slateId?: string) => Promise<SlateSnapshot[]>;
  restoreSlateSnapshot: (snapshotId: string, slateId?: string) => Promise<SlateSnapshotState>;
}

export interface SlateExtras {
  exposures: SlateExposure[];
  outrightPositions: OutrightPosition[];
}
