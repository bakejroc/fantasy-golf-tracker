import type { FantasyTeam } from '../data/types';
import { getFallbackTeams, loadOutrightPositions, loadSlateExposures, loadTeams, saveOutrightPositions, saveSlateExposures, saveTeams } from './localStorage';
import { createLegacySlateOption } from './slateHelpers';
import type { SlateSnapshot, StorageStatus, TeamRepository } from './types';

export const createLocalStorageStatus = (detail?: string, error?: string): StorageStatus => ({
  mode: 'localStorage',
  label: 'Local browser storage',
  detail: detail ?? 'Teams are saved only in this browser with LocalStorage.',
  isShared: false,
  error,
});

export const createLocalStorageRepository = (status?: StorageStatus): TeamRepository => ({
  status: status ?? createLocalStorageStatus(),
  listSlates: async () => [createLegacySlateOption()],
  ensureSlateForTournament: async () => createLegacySlateOption(),
  ensureSlateForCalendarEvent: async () => createLegacySlateOption(),
  loadTeams: async () => loadTeams(),
  saveTeams: async (teams: FantasyTeam[], _slateId, extras) => {
    saveTeams(teams);
    if (extras) {
      saveSlateExposures(extras.exposures);
      saveOutrightPositions(extras.outrightPositions);
    }
  },
  loadSlateExtras: async () => ({
    exposures: loadSlateExposures(),
    outrightPositions: loadOutrightPositions(),
  }),
  resetTeams: async () => {
    const teams = getFallbackTeams();
    saveTeams(teams);
    return teams;
  },
  loadAuditLogs: async () => [],
  recordAuditLog: async () => undefined,
  createSlateSnapshot: async (reason: string): Promise<SlateSnapshot> => ({
    id: 'local-snapshot-unavailable',
    slateId: 'local-browser-slate',
    reason,
    teamCount: loadTeams().length,
    uniquePlayerCount: new Set(loadTeams().flatMap((team) => team.golferIds)).size,
    exposureCount: loadSlateExposures().length,
    outrightCount: loadOutrightPositions().length,
    createdAt: new Date().toISOString(),
  }),
  loadSlateSnapshots: async () => [],
  restoreSlateSnapshot: async () => ({
    teams: loadTeams(),
    extras: {
      exposures: loadSlateExposures(),
      outrightPositions: loadOutrightPositions(),
    },
  }),
});
