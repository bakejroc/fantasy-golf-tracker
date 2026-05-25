import type { FantasyTeam } from '../data/types';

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
  createdAt: string;
  updatedAt: string;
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
  loadTeams: () => Promise<FantasyTeam[]>;
  saveTeams: (teams: FantasyTeam[]) => Promise<void>;
  resetTeams: () => Promise<FantasyTeam[]>;
}
