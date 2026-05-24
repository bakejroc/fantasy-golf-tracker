import { normalisePgaTourTournament } from '../normalise';
import type { TournamentSource } from '../types';

export const pgaTourSource: TournamentSource = {
  name: 'pga-tour',
  description:
    'Future PGA Tour adapter path. pgatourPY is a useful reference for endpoint concepts, but this React app will consume a browser-safe API adapter.',
  fetchTournament: async () =>
    normalisePgaTourTournament({
      source: 'pga-tour',
      fetchedAt: new Date().toISOString(),
      payload: null,
    }),
};
