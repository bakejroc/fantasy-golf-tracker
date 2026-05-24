import { normaliseEspnTournament } from '../normalise';
import type { TournamentSource } from '../types';
import { ESPN_PROXY_URL, ESPN_SCOREBOARD_URL } from '../espnAdapter';

const fetchJson = async (url: string): Promise<unknown> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`);
  }
  return response.json();
};

export const espnSource: TournamentSource = {
  name: 'espn',
  description: 'Live ESPN PGA leaderboard data normalized into the app Tournament shape.',
  fetchTournament: async () => {
    let payload: unknown;
    try {
      payload = await fetchJson(ESPN_SCOREBOARD_URL);
    } catch (directError) {
      try {
        payload = await fetchJson(ESPN_PROXY_URL);
      } catch (proxyError) {
        const directMessage = directError instanceof Error ? directError.message : 'Direct ESPN request failed';
        const proxyMessage = proxyError instanceof Error ? proxyError.message : 'Netlify proxy request failed';
        throw new Error(`ESPN Live failed. Direct: ${directMessage}. Proxy: ${proxyMessage}.`);
      }
    }

    return normaliseEspnTournament({
      source: 'espn',
      fetchedAt: new Date().toISOString(),
      payload,
    });
  },
};
