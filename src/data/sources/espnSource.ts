import { normaliseEspnTournament } from '../normalise';
import type { TournamentCalendarEvent, TournamentSource } from '../types';
import { ESPN_PROXY_URL, ESPN_SCOREBOARD_URL, getEspnDateParam, normalizeEspnCalendar, normalizeEspnScoreboard } from '../espnAdapter';
import type { EspnScoreboardResponse } from '../espnTypes';

const fetchJson = async (url: string): Promise<unknown> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`);
  }
  return response.json();
};

const buildScoreboardUrl = (dates?: string): string => {
  if (!dates) return ESPN_SCOREBOARD_URL;
  return `${ESPN_SCOREBOARD_URL}?dates=${encodeURIComponent(dates)}`;
};

const buildProxyUrl = (dates?: string): string => {
  if (!dates) return ESPN_PROXY_URL;
  return `${ESPN_PROXY_URL}?dates=${encodeURIComponent(dates)}`;
};

const fetchScoreboardPayload = async (dates?: string): Promise<unknown> => {
  const directUrl = buildScoreboardUrl(dates);
  const proxyUrl = buildProxyUrl(dates);

  try {
    return await fetchJson(directUrl);
  } catch (directError) {
    try {
      return await fetchJson(proxyUrl);
    } catch (proxyError) {
      const directMessage = directError instanceof Error ? directError.message : 'Direct ESPN request failed';
      const proxyMessage = proxyError instanceof Error ? proxyError.message : 'Netlify proxy request failed';
      throw new Error(`ESPN Live failed. Direct: ${directMessage}. Proxy: ${proxyMessage}.`);
    }
  }
};

export const espnSource: TournamentSource = {
  name: 'espn',
  description: 'Live ESPN PGA leaderboard data normalized into the app Tournament shape.',
  fetchTournament: async () => {
    const payload = await fetchScoreboardPayload();
    return normaliseEspnTournament({
      source: 'espn',
      fetchedAt: new Date().toISOString(),
      payload,
    });
  },
  fetchCalendar: async () => {
    const now = new Date();
    const fetchedAt = now.toISOString();
    const year = now.getUTCFullYear();
    // Load next season in December so an operator can prepare the first slate early.
    const years = now.getUTCMonth() === 11 ? [year, year + 1] : [year];
    const results = await Promise.allSettled(years.map(async (seasonYear) => {
      const payload = await fetchScoreboardPayload(String(seasonYear));
      return normalizeEspnCalendar(payload as EspnScoreboardResponse, fetchedAt, seasonYear);
    }));
    const events = results.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
    if (!events.length) {
      const failure = results.find((result) => result.status === 'rejected');
      if (failure?.status === 'rejected') throw failure.reason;
      throw new Error('ESPN returned no events for the requested PGA calendar.');
    }
    const byId = new Map(events.map((event) => [event.sourceEventId, event]));
    return [...byId.values()].sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt));
  },
  fetchTournamentForCalendarEvent: async (event: TournamentCalendarEvent) => {
    const fetchedAt = new Date().toISOString();
    const payload = await fetchScoreboardPayload(getEspnDateParam(event.startsAt));
    return normalizeEspnScoreboard(payload as EspnScoreboardResponse, fetchedAt, event.sourceEventId);
  },
};
