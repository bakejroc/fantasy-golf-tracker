import { describe, expect, it } from 'vitest';
import type { FantasyTeam } from '../data/types';
import { matchTeamRoster } from '../utils/playerMatching';
import { fantasyTeamsToSupabaseRows, mapSupabaseRowsToFantasyTeams } from './supabaseRepository';

const team: FantasyTeam = {
  id: 'imported-lineup-1',
  name: 'Lineup 1',
  manager: 'Imported slate',
  golferIds: ['Rory McIlroy', 'scottie-scheffler'],
  createdAt: '2026-05-24T10:00:00.000Z',
  updatedAt: '2026-05-24T10:00:00.000Z',
};

describe('Supabase team repository mapping', () => {
  it('maps app teams into Supabase rows without requiring UUID team ids', () => {
    const rows = fantasyTeamsToSupabaseRows([team], 'current-slate');

    expect(rows.teamRows[0]).toMatchObject({
      id: 'imported-lineup-1',
      slate_id: 'current-slate',
      name: 'Lineup 1',
      manager: 'Imported slate',
    });
    expect(rows.teamPlayerRows.map((player) => player.roster_id)).toEqual(['Rory McIlroy', 'scottie-scheffler']);
  });

  it('maps Supabase rows back into FantasyTeam objects with ordered golfer ids', () => {
    const teams = mapSupabaseRowsToFantasyTeams([
      {
        id: 'team-1',
        slate_id: 'current-slate',
        name: 'Shared Team',
        manager: 'Syndicate',
        created_at: '2026-05-24T10:00:00.000Z',
        updated_at: '2026-05-24T10:00:00.000Z',
        team_players: [
          {
            id: 'player-row-2',
            team_id: 'team-1',
            roster_id: 'Scottie Scheffler',
            sort_order: 1,
            created_at: '2026-05-24T10:00:00.000Z',
          },
          {
            id: 'player-row-1',
            team_id: 'team-1',
            roster_id: 'Rory McIlroy',
            sort_order: 0,
            created_at: '2026-05-24T10:00:00.000Z',
          },
        ],
      },
    ]);

    expect(teams[0].golferIds).toEqual(['Rory McIlroy', 'Scottie Scheffler']);
  });

  it('keeps imported golfer names compatible with existing matching', () => {
    const [match] = matchTeamRoster(team, [
      {
        id: 'rory-mcilroy',
        name: 'Rory McIlroy',
        country: 'Northern Ireland',
        sourceIds: { espn: '4608' },
        position: 1,
        scoreToPar: -10,
        thru: 'F',
        status: 'active',
        rounds: [],
      },
    ], 'espn');

    expect(match.matchType).toBe('name');
    expect(match.player?.id).toBe('rory-mcilroy');
  });
});
