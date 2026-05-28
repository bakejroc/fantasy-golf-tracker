import type { FantasyTeam } from '../data/types';
import { getFallbackTeams, loadOutrightPositions, loadSlateExposures, loadTeams, saveOutrightPositions, saveSlateExposures, saveTeams } from './localStorage';
import { createLegacySlateOption } from './slateHelpers';
import type { StorageStatus, TeamRepository } from './types';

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
  saveTeams: async (teams: FantasyTeam[]) => saveTeams(teams),
  loadSlateExtras: async () => ({
    exposures: loadSlateExposures(),
    outrightPositions: loadOutrightPositions(),
  }),
  saveSlateExtras: async (extras) => {
    saveSlateExposures(extras.exposures);
    saveOutrightPositions(extras.outrightPositions);
  },
  resetTeams: async () => {
    const teams = getFallbackTeams();
    saveTeams(teams);
    return teams;
  },
});
