import type { FantasyTeam } from '../data/types';

const STORAGE_KEY = 'fantasy-golf-tracker:teams:v1';

const fallbackTeams: FantasyTeam[] = [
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

export const createTeam = (name: string, manager: string): FantasyTeam => ({
  id: crypto.randomUUID(),
  name: name.trim(),
  manager: manager.trim(),
  golferIds: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export const loadTeams = (): FantasyTeam[] => {
  if (!isBrowser()) return fallbackTeams;

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    saveTeams(fallbackTeams);
    return fallbackTeams;
  }

  try {
    const parsed = JSON.parse(raw) as FantasyTeam[];
    return Array.isArray(parsed) ? parsed : fallbackTeams;
  } catch {
    return fallbackTeams;
  }
};

export const saveTeams = (teams: FantasyTeam[]): void => {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
};

export const resetTeams = (): FantasyTeam[] => {
  saveTeams(fallbackTeams);
  return fallbackTeams;
};
