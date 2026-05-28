import { describe, expect, it } from 'vitest';
import type { FantasyTeam } from '../data/types';
import { matchTeamRoster } from '../utils/playerMatching';
import {
  fantasyTeamsToSupabaseRows,
  mapSupabaseExposureRowsToSlateExposures,
  mapSupabaseOutrightRowsToPositions,
  mapSupabaseRowsToFantasyTeams,
  mapSupabaseSlateRowsToOptions,
  outrightPositionsToSupabaseRows,
  slateExposuresToSupabaseRows,
} from './supabaseRepository';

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

  it('maps Supabase slate rows with tournament metadata', () => {
    const options = mapSupabaseSlateRowsToOptions([
      {
        id: 'slate-espn-401703485',
        competition_id: 'fantasy-golf-tracker-default',
        name: 'The Memorial Tournament',
        is_active: false,
        source: 'espn',
        source_event_id: '401703485',
        tournament_name: 'The Memorial Tournament',
        starts_at: '2026-06-04T12:00:00.000Z',
        ends_at: null,
        created_at: '2026-05-24T10:00:00.000Z',
        updated_at: '2026-05-24T10:00:00.000Z',
      },
    ]);
    const option = options.find((slateOption) => slateOption.id === 'slate-espn-401703485');

    expect(option).toMatchObject({
      id: 'slate-espn-401703485',
      label: 'The Memorial Tournament',
      source: 'espn',
      sourceEventId: '401703485',
      isCurrent: false,
    });
  });

  it('hides legacy current slate rows from normal tournament options', () => {
    const options = mapSupabaseSlateRowsToOptions([
      {
        id: 'fantasy-golf-tracker-current-slate',
        competition_id: 'fantasy-golf-tracker-default',
        name: 'Current Slate',
        is_active: true,
        source: null,
        source_event_id: null,
        tournament_name: null,
        starts_at: null,
        ends_at: null,
        created_at: '2026-05-24T10:00:00.000Z',
        updated_at: '2026-05-24T10:00:00.000Z',
      },
    ]);

    expect(options).toEqual([]);
  });

  it('maps slate exposures to and from Supabase rows', () => {
    const rows = slateExposuresToSupabaseRows(
      [
        {
          playerName: 'Scottie Scheffler',
          playerKey: 'scottie-scheffler',
          ourExposure: 65,
          fieldExposure: 51,
          overUnder: 14,
          wave: 'AM/PM',
          madeCutNote: 'None',
          sourceRowNumber: 2,
        },
      ],
      'slate-espn-401703485',
    );

    expect(rows[0]).toMatchObject({
      slate_id: 'slate-espn-401703485',
      player_name: 'Scottie Scheffler',
      player_key: 'scottie-scheffler',
      our_exposure: 65,
      field_exposure: 51,
      over_under: 14,
      wave: 'AM/PM',
      made_cut_note: 'None',
      source_row_number: 2,
    });
    expect(mapSupabaseExposureRowsToSlateExposures(rows)).toEqual([
      {
        playerName: 'Scottie Scheffler',
        playerKey: 'scottie-scheffler',
        ourExposure: 65,
        fieldExposure: 51,
        overUnder: 14,
        wave: 'AM/PM',
        madeCutNote: 'None',
        sourceRowNumber: 2,
      },
    ]);
  });

  it('maps outright positions to and from Supabase rows', () => {
    const rows = outrightPositionsToSupabaseRows(
      [
        {
          playerName: 'Rory McIlroy',
          backStake: 5,
          priceTaken: 12,
          grossReturn: 60,
          netResult: 53,
          sourceRowNumber: 3,
        },
      ],
      'slate-espn-401703485',
    );

    expect(rows[0]).toMatchObject({
      slate_id: 'slate-espn-401703485',
      player_name: 'Rory McIlroy',
      back_stake: 5,
      price_taken: 12,
      gross_return: 60,
      net_result: 53,
      source_row_number: 3,
    });
    expect(mapSupabaseOutrightRowsToPositions(rows)).toEqual([
      {
        playerName: 'Rory McIlroy',
        backStake: 5,
        priceTaken: 12,
        grossReturn: 60,
        netResult: 53,
        sourceRowNumber: 3,
      },
    ]);
  });
});
