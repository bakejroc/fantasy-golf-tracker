import { normaliseEspnTournament } from '../normalise';
import type { TournamentSource } from '../types';

export const espnSource: TournamentSource = {
  name: 'espn',
  description: 'Phase 2 placeholder for an ESPN leaderboard adapter that outputs the same normalized Tournament type.',
  fetchTournament: async () =>
    normaliseEspnTournament({
      source: 'espn',
      fetchedAt: new Date().toISOString(),
      payload: null,
    }),
};
