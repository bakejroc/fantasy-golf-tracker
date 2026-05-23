import { mockTournament } from '../mockTournament';
import { normaliseMockTournament } from '../normalise';
import type { TournamentSource } from '../types';

export const mockSource: TournamentSource = {
  name: 'mock',
  description: 'Local realistic mock data for Phase 1 development and demos.',
  fetchTournament: async () =>
    normaliseMockTournament({
      source: 'mock',
      fetchedAt: new Date().toISOString(),
      payload: mockTournament,
    }),
};
