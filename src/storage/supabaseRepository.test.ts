import { describe, expect, it, vi } from 'vitest';
import type { FantasyTeam } from '../data/types';
import { matchTeamRoster } from '../utils/playerMatching';
import {
  createSupabaseRepository,
  createSupabaseTeamId,
  fantasyTeamsToSupabaseRows,
  getAppTeamIdFromSupabaseId,
  mapSupabaseExposureRowsToSlateExposures,
  mapSupabaseAuditRowsToLogs,
  mapSupabaseOutrightRowsToPositions,
  mapSupabaseRowsToFantasyTeams,
  mapSupabaseSlateRowsToOptions,
  mapSupabaseSnapshotRowsToSnapshots,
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
      id: 'current-slate__imported-lineup-1',
      slate_id: 'current-slate',
      name: 'Lineup 1',
      manager: 'Imported slate',
    });
    expect(rows.teamPlayerRows.every((player) => player.team_id === 'current-slate__imported-lineup-1')).toBe(true);
    expect(rows.teamPlayerRows.map((player) => player.roster_id)).toEqual(['Rory McIlroy', 'scottie-scheffler']);
  });

  it('scopes repeated imported lineup ids by slate to avoid Supabase primary key collisions', () => {
    expect(createSupabaseTeamId('slate-espn-401811949', 'imported-lineup-1')).not.toBe(
      createSupabaseTeamId('slate-espn-401811950', 'imported-lineup-1'),
    );
    expect(getAppTeamIdFromSupabaseId('slate-espn-401811950__imported-lineup-1', 'slate-espn-401811950')).toBe(
      'imported-lineup-1',
    );
  });

  it('maps Supabase rows back into FantasyTeam objects with ordered golfer ids', () => {
    const teams = mapSupabaseRowsToFantasyTeams([
      {
        id: 'current-slate__team-1',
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

    expect(teams[0].id).toBe('team-1');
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

  it('maps audit log rows into app audit models', () => {
    const logs = mapSupabaseAuditRowsToLogs([
      {
        id: 'audit-1',
        slate_id: 'slate-espn-401703485',
        action: 'workbook_replace',
        source: 'workbook',
        message: 'Replaced slate.',
        team_count: 40,
        unique_player_count: 70,
        exposure_count: 120,
        outright_count: 10,
        created_at: '2026-05-29T10:00:00.000Z',
      },
    ]);

    expect(logs[0]).toMatchObject({
      id: 'audit-1',
      slateId: 'slate-espn-401703485',
      action: 'workbook_replace',
      teamCount: 40,
      uniquePlayerCount: 70,
      exposureCount: 120,
      outrightCount: 10,
    });
  });

  it('maps snapshot rows without exposing raw JSON payloads in the summary model', () => {
    const snapshots = mapSupabaseSnapshotRowsToSnapshots([
      {
        id: 'snapshot-1',
        slate_id: 'slate-espn-401703485',
        reason: 'Before replace',
        team_count: 2,
        unique_player_count: 10,
        exposure_count: 3,
        outright_count: 1,
        teams_json: [team],
        exposures_json: [],
        outright_positions_json: [],
        created_at: '2026-05-29T10:00:00.000Z',
      },
    ]);

    expect(snapshots[0]).toEqual({
      id: 'snapshot-1',
      slateId: 'slate-espn-401703485',
      reason: 'Before replace',
      teamCount: 2,
      uniquePlayerCount: 10,
      exposureCount: 3,
      outrightCount: 1,
      createdAt: '2026-05-29T10:00:00.000Z',
    });
  });
});

describe('atomic Supabase writes', () => {
  const repository = (rpc: ReturnType<typeof vi.fn>) =>
    createSupabaseRepository({ rpc } as unknown as Parameters<typeof createSupabaseRepository>[0]);

  it('keeps lineup-only saves separate from explicit Sheet 2 clearing', async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    const repo = repository(rpc);
    await repo.saveTeams([team], 'opener');
    await repo.saveTeams([team], 'opener', { exposures: [], outrightPositions: [] });
    expect(rpc).toHaveBeenNthCalledWith(1, 'replace_slate_teams', expect.objectContaining({ target_slate_id: 'opener' }));
    expect(rpc).toHaveBeenNthCalledWith(2, 'replace_slate_workbook', expect.objectContaining({
      target_slate_id: 'opener', replacement_exposures: [], replacement_outrights: [],
    }));
  });

  it('submits one complete workbook and never retries a failed RPC as separate writes', async () => {
    const rpc = vi.fn().mockResolvedValue({ error: { message: 'Rejected' } });
    await expect(repository(rpc).saveTeams([team], 'opener', {
      exposures: [{ playerName: 'Player', playerKey: 'player' }],
      outrightPositions: [{ playerName: 'Player', backStake: 1, priceTaken: 3, grossReturn: 3, netResult: 2 }],
    })).rejects.toThrow(/Rejected/);
    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc).toHaveBeenCalledWith('replace_slate_workbook', {
      target_slate_id: 'opener',
      replacement_teams: [expect.objectContaining({ slate_id: 'opener' })],
      replacement_players: expect.arrayContaining([expect.objectContaining({ team_id: 'opener__imported-lineup-1' })]),
      replacement_exposures: [expect.objectContaining({ player_key: 'player' })],
      replacement_outrights: [expect.objectContaining({ net_result: 2 })],
    });
  });
});
