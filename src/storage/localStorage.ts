import type { FantasyTeam, OutrightPosition, SlateExposure } from '../data/types';
import { createTeam } from './teamFactory';

const STORAGE_KEY = 'fantasy-golf-tracker:teams:v1';
const EXPOSURES_STORAGE_KEY = 'fantasy-golf-tracker:slate-exposures:v1';
const OUTRIGHTS_STORAGE_KEY = 'fantasy-golf-tracker:outright-positions:v1';

export const fallbackTeams: FantasyTeam[] = [
  {
    id: 'team-aces',
    name: 'Back Nine Aces',
    manager: 'Jake',
    golferIds: ['scottie-scheffler', 'hideki-matsuyama', 'tommy-fleetwood'],
    createdAt: '2026-05-22T09:00:00.000Z',
    updatedAt: '2026-05-22T09:00:00.000Z',
  },
  {
    id: 'team-syndicate',
    name: 'Syndicate Chalk',
    manager: 'Golf Crew',
    golferIds: ['rory-mcilroy', 'xander-schauffele', 'ludvig-aberg'],
    createdAt: '2026-05-22T09:00:00.000Z',
    updatedAt: '2026-05-22T09:00:00.000Z',
  },
];

const isBrowser = (): boolean => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export { createTeam };

export const getFallbackTeams = (): FantasyTeam[] => fallbackTeams.map((team) => ({ ...team, golferIds: [...team.golferIds] }));

export const loadTeams = (): FantasyTeam[] => {
  if (!isBrowser()) return getFallbackTeams();

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const teams = getFallbackTeams();
    saveTeams(teams);
    return teams;
  }

  try {
    const parsed = JSON.parse(raw) as FantasyTeam[];
    return Array.isArray(parsed) ? parsed : getFallbackTeams();
  } catch {
    return getFallbackTeams();
  }
};

export const saveTeams = (teams: FantasyTeam[]): void => {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
};

export const loadSlateExposures = (): SlateExposure[] => {
  if (!isBrowser()) return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(EXPOSURES_STORAGE_KEY) ?? '[]') as SlateExposure[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveSlateExposures = (exposures: SlateExposure[]): void => {
  if (!isBrowser()) return;
  window.localStorage.setItem(EXPOSURES_STORAGE_KEY, JSON.stringify(exposures));
};

export const loadOutrightPositions = (): OutrightPosition[] => {
  if (!isBrowser()) return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(OUTRIGHTS_STORAGE_KEY) ?? '[]') as OutrightPosition[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveOutrightPositions = (positions: OutrightPosition[]): void => {
  if (!isBrowser()) return;
  window.localStorage.setItem(OUTRIGHTS_STORAGE_KEY, JSON.stringify(positions));
};

export const resetTeams = (): FantasyTeam[] => {
  const teams = getFallbackTeams();
  saveTeams(teams);
  return teams;
};
