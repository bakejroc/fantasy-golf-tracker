import { describe, expect, it } from 'vitest';
import type { FantasyTeam, Player } from '../data/types';
import { matchTeamRoster, normalizePlayerName, slugifyName } from './playerMatching';

const players: Player[] = [
  {
    id: 'rory-mcilroy',
    name: 'Rory McIlroy',
    country: 'Northern Ireland',
    sourceIds: { espn: '4608' },
    aliases: ['R. McIlroy'],
    position: 4,
    scoreToPar: -4,
    thru: 1,
    status: 'active',
    rounds: [],
  },
  {
    id: 'si-woo-kim',
    name: 'Si Woo Kim',
    country: 'South Korea',
    sourceIds: { espn: '7081' },
    position: 1,
    scoreToPar: -19,
    thru: 3,
    status: 'active',
    rounds: [],
  },
];

const team = (golferIds: string[]): FantasyTeam => ({
  id: 'team',
  name: 'Team',
  manager: 'Manager',
  golferIds,
  createdAt: '2026-05-23T12:00:00.000Z',
  updatedAt: '2026-05-23T12:00:00.000Z',
});

describe('player matching', () => {
  it('normalizes and slugifies names consistently', () => {
    expect(normalizePlayerName('Rory McIlroy')).toBe('rory mcilroy');
    expect(slugifyName('Si Woo Kim')).toBe('si-woo-kim');
  });

  it('matches by exact normalized player id', () => {
    const [match] = matchTeamRoster(team(['rory-mcilroy']), players, 'espn');

    expect(match.matchType).toBe('id');
    expect(match.player?.name).toBe('Rory McIlroy');
  });

  it('matches by source id', () => {
    const [match] = matchTeamRoster(team(['4608']), players, 'espn');

    expect(match.matchType).toBe('source-id');
    expect(match.player?.id).toBe('rory-mcilroy');
  });

  it('matches by normalized name', () => {
    const [match] = matchTeamRoster(team(['Si Woo Kim']), players, 'espn');

    expect(match.matchType).toBe('name');
    expect(match.player?.id).toBe('si-woo-kim');
  });

  it('matches by alias fallback and returns unmatched roster ids', () => {
    const matches = matchTeamRoster(team(['rory-mc-ilroy', 'not-a-player']), [{ ...players[0], id: 'espn-rory' }], 'espn');

    expect(matches[0].matchType).toBe('alias');
    expect(matches[0].player?.name).toBe('Rory McIlroy');
    expect(matches[1].matchType).toBe('unmatched');
    expect(matches[1].player).toBeUndefined();
  });
});
