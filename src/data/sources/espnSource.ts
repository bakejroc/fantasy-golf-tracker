import { normaliseEspnTournament } from '../normalise';
import type { TournamentCalendarEvent, TournamentSource } from '../types';
import { ESPN_PROXY_URL, ESPN_SCOREBOARD_URL, getEspnDateParam, normalizeEspnCalendar, normalizeEspnScoreboard } from '../espnAdapter';
import type { EspnScoreboardResponse } from '../espnTypes';

const fetchJson = async (url: string): Promise<unknown> => {
  const response = await fetch(url);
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
    const fetchedAt = new Date().toISOString();
    const payload = await fetchScoreboardPayload();
    return normalizeEspnCalendar(payload as EspnScoreboardResponse, fetchedAt);
  },
  fetchTournamentForCalendarEvent: async (event: TournamentCalendarEvent) => {
    const fetchedAt = new Date().toISOString();
    const payload = await fetchScoreboardPayload(getEspnDateParam(event.startsAt));
    return normalizeEspnScoreboard(payload as EspnScoreboardResponse, fetchedAt, event.sourceEventId);
  },
};
