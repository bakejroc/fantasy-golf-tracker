import type { FantasyTeam } from '../data/types';

export const createTeam = (name: string, manager: string): FantasyTeam => ({
  id: crypto.randomUUID(),
  name: name.trim(),
  manager: manager.trim(),
  golferIds: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});
