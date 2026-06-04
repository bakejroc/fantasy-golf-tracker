import type { SupabaseClient } from '@supabase/supabase-js';
import type { DataSourceName, FantasyTeam, OutrightPosition, SlateExposure, Tournament, TournamentCalendarEvent } from '../data/types';
import { getFallbackTeams } from './localStorage';
import {
  ACTIVE_COMPETITION_ID,
  ACTIVE_COMPETITION_SLUG,
  ACTIVE_SLATE_ID,
  calendarEventToSlateOption,
  createSlateIdForTournament,
  getCalendarEventSourceEventId,
  getTournamentSourceEventId,
  isLegacySlateOption,
} from './slateHelpers';
import type {
  SlateAuditInput,
  SlateAuditLog,
  SlateExtras,
  SlateOption,
  SlateSnapshot,
  SlateSnapshotState,
  StorageStatus,
  TeamRepository,
} from './types';

interface SupabaseTeamRow {
  id: string;
  slate_id: string;
  name: string;
  manager: string;
  created_at: string;
  updated_at: string;
}

interface SupabaseTeamPlayerRow {
  id: string;
  team_id: string;
  roster_id: string;
  sort_order: number;
  created_at: string;
}

interface SupabaseSlateRow {
  id: string;
  competition_id: string;
  name: string;
  is_active: boolean;
  source?: DataSourceName | null;
  source_event_id?: string | null;
  tournament_name?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  created_at: string;
  updated_at: string;
}

interface SupabaseTeamWithPlayers extends SupabaseTeamRow {
  team_players?: SupabaseTeamPlayerRow[];
}

interface SupabaseExposureRow {
  id: string;
  slate_id: string;
  player_name: string;
  player_key: string;
  our_exposure?: number | null;
  field_exposure?: number | null;
  over_under?: number | null;
  wave?: string | null;
  made_cut_note?: string | null;
  source_row_number?: number | null;
  created_at: string;
}

interface SupabaseOutrightRow {
  id: string;
  slate_id: string;
  player_name: string;
  back_stake: number;
  price_taken: number;
  gross_return: number;
  net_result: number;
  source_row_number?: number | null;
  created_at: string;
}

interface SupabaseAuditRow {
  id: string;
  slate_id: string;
  action: SlateAuditLog['action'];
  source: SlateAuditLog['source'];
  message: string;
  team_count: number;
  unique_player_count: number;
  exposure_count: number;
  outright_count: number;
  created_at: string;
}

interface SupabaseSnapshotRow {
  id: string;
  slate_id: string;
  reason: string;
  team_count: number;
  unique_player_count: number;
  exposure_count: number;
  outright_count: number;
  teams_json: FantasyTeam[];
  exposures_json: SlateExposure[];
  outright_positions_json: OutrightPosition[];
  created_at: string;
}

const createSharedStorageStatus = (): StorageStatus => ({
  mode: 'supabase',
  label: 'Shared Supabase storage',
  detail: 'Teams load from the shared active slate in Supabase.',
  isShared: true,
});

const nowIso = () => new Date().toISOString();

const createId = (prefix: string): string => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const countUniquePlayers = (teams: FantasyTeam[]): number => new Set(teams.flatMap((team) => team.golferIds)).size;

const summarizeSlateState = (teams: FantasyTeam[], extras: SlateExtras) => ({
  team_count: teams.length,
  unique_player_count: countUniquePlayers(teams),
  exposure_count: extras.exposures.length,
  outright_count: extras.outrightPositions.length,
});

export const createSupabaseTeamId = (slateId: string, teamId: string): string => `${slateId}__${teamId}`;

export const getAppTeamIdFromSupabaseId = (teamId: string, slateId: string): string => {
  const prefix = `${slateId}__`;
  return teamId.startsWith(prefix) ? teamId.slice(prefix.length) : teamId;
};

export const mapSupabaseRowsToFantasyTeams = (rows: SupabaseTeamWithPlayers[]): FantasyTeam[] =>
  rows.map((team) => ({
    id: getAppTeamIdFromSupabaseId(team.id, team.slate_id),
    name: team.name,
    manager: team.manager,
    golferIds: [...(team.team_players ?? [])].sort((left, right) => left.sort_order - right.sort_order).map((player) => player.roster_id),
    createdAt: team.created_at,
    updatedAt: team.updated_at,
  }));

export const fantasyTeamsToSupabaseRows = (
  teams: FantasyTeam[],
  slateId: string,
): { teamRows: SupabaseTeamRow[]; teamPlayerRows: SupabaseTeamPlayerRow[] } => {
  const insertedAt = nowIso();

  return {
    teamRows: teams.map((team) => ({
      id: createSupabaseTeamId(slateId, team.id),
      slate_id: slateId,
      name: team.name,
      manager: team.manager,
      created_at: team.createdAt,
      updated_at: team.updatedAt,
    })),
    teamPlayerRows: teams.flatMap((team) => {
      const supabaseTeamId = createSupabaseTeamId(slateId, team.id);
      return team.golferIds.map((rosterId, index) => ({
        id: createId('team-player'),
        team_id: supabaseTeamId,
        roster_id: rosterId,
        sort_order: index,
        created_at: insertedAt,
      }));
    }),
  };
};

export const mapSupabaseExposureRowsToSlateExposures = (rows: SupabaseExposureRow[]): SlateExposure[] =>
  rows.map((row) => ({
    playerName: row.player_name,
    playerKey: row.player_key,
    ourExposure: row.our_exposure ?? undefined,
    fieldExposure: row.field_exposure ?? undefined,
    overUnder: row.over_under ?? undefined,
    wave: row.wave ?? undefined,
    madeCutNote: row.made_cut_note ?? undefined,
    sourceRowNumber: row.source_row_number ?? undefined,
  }));

export const slateExposuresToSupabaseRows = (exposures: SlateExposure[], slateId: string): SupabaseExposureRow[] => {
  const insertedAt = nowIso();
  return exposures.map((exposure) => ({
    id: createId('slate-exposure'),
    slate_id: slateId,
    player_name: exposure.playerName,
    player_key: exposure.playerKey,
    our_exposure: exposure.ourExposure ?? null,
    field_exposure: exposure.fieldExposure ?? null,
    over_under: exposure.overUnder ?? null,
    wave: exposure.wave ?? null,
    made_cut_note: exposure.madeCutNote ?? null,
    source_row_number: exposure.sourceRowNumber ?? null,
    created_at: insertedAt,
  }));
};

export const mapSupabaseOutrightRowsToPositions = (rows: SupabaseOutrightRow[]): OutrightPosition[] =>
  rows.map((row) => ({
    playerName: row.player_name,
    backStake: row.back_stake,
    priceTaken: row.price_taken,
    grossReturn: row.gross_return,
    netResult: row.net_result,
    sourceRowNumber: row.source_row_number ?? undefined,
  }));

export const mapSupabaseAuditRowsToLogs = (rows: SupabaseAuditRow[]): SlateAuditLog[] =>
  rows.map((row) => ({
    id: row.id,
    slateId: row.slate_id,
    action: row.action,
    source: row.source,
    message: row.message,
    teamCount: row.team_count,
    uniquePlayerCount: row.unique_player_count,
    exposureCount: row.exposure_count,
    outrightCount: row.outright_count,
    createdAt: row.created_at,
  }));

export const mapSupabaseSnapshotRowsToSnapshots = (rows: SupabaseSnapshotRow[]): SlateSnapshot[] =>
  rows.map((row) => ({
    id: row.id,
    slateId: row.slate_id,
    reason: row.reason,
    teamCount: row.team_count,
    uniquePlayerCount: row.unique_player_count,
    exposureCount: row.exposure_count,
    outrightCount: row.outright_count,
    createdAt: row.created_at,
  }));

export const outrightPositionsToSupabaseRows = (positions: OutrightPosition[], slateId: string): SupabaseOutrightRow[] => {
  const insertedAt = nowIso();
  return positions.map((position) => ({
    id: createId('outright-position'),
    slate_id: slateId,
    player_name: position.playerName,
    back_stake: position.backStake,
    price_taken: position.priceTaken,
    gross_return: position.grossReturn,
    net_result: position.netResult,
    source_row_number: position.sourceRowNumber ?? null,
    created_at: insertedAt,
  }));
};

export const mapSupabaseSlateRowsToOptions = (rows: SupabaseSlateRow[]): SlateOption[] => {
  return rows.map((row) => ({
    id: row.id,
    label: row.tournament_name ?? row.name,
    detail: row.starts_at ? new Date(row.starts_at).toLocaleDateString() : row.name,
    isCurrent: row.id === ACTIVE_SLATE_ID || row.is_active,
    source: row.source ?? undefined,
    sourceEventId: row.source_event_id ?? undefined,
  })).filter((option) => !isLegacySlateOption(option));
};

const throwIfError = (error: { message: string } | null, action: string) => {
  if (error) throw new Error(`${action}: ${error.message}`);
};

const ensureActiveSlate = async (client: SupabaseClient): Promise<string> => {
  const timestamp = nowIso();

  const { error: competitionError } = await client.from('competitions').upsert(
    {
      id: ACTIVE_COMPETITION_ID,
      slug: ACTIVE_COMPETITION_SLUG,
      name: 'Fantasy Golf Tracker',
      created_at: timestamp,
      updated_at: timestamp,
    },
    { onConflict: 'id' },
  );
  throwIfError(competitionError, 'Could not ensure competition');

  const { error: slateError } = await client.from('slates').upsert(
    {
      id: ACTIVE_SLATE_ID,
      competition_id: ACTIVE_COMPETITION_ID,
      name: 'Current Slate',
      is_active: true,
      created_at: timestamp,
      updated_at: timestamp,
    },
    { onConflict: 'id' },
  );
  throwIfError(slateError, 'Could not ensure active slate');

  return ACTIVE_SLATE_ID;
};

const ensureTournamentSlate = async (client: SupabaseClient, tournament: Tournament, source: DataSourceName): Promise<SlateOption> => {
  await ensureActiveSlate(client);
  const timestamp = nowIso();
  const sourceEventId = getTournamentSourceEventId(tournament, source);
  const slateId = createSlateIdForTournament(source, sourceEventId);

  const { error } = await client.from('slates').upsert(
    {
      id: slateId,
      competition_id: ACTIVE_COMPETITION_ID,
      name: tournament.name,
      is_active: false,
      source,
      source_event_id: sourceEventId,
      tournament_name: tournament.name,
      starts_at: tournament.startsAt,
      ends_at: undefined,
      created_at: timestamp,
      updated_at: timestamp,
    },
    { onConflict: 'id' },
  );
  throwIfError(error, 'Could not ensure tournament slate');

  return {
    id: slateId,
    label: tournament.name,
    detail: tournament.startsAt ? new Date(tournament.startsAt).toLocaleDateString() : 'Tournament slate',
    isCurrent: false,
    source,
    sourceEventId,
  };
};

const ensureCalendarEventSlate = async (client: SupabaseClient, event: TournamentCalendarEvent, source: DataSourceName): Promise<SlateOption> => {
  await ensureActiveSlate(client);
  const timestamp = nowIso();
  const sourceEventId = getCalendarEventSourceEventId(event);
  const slateId = createSlateIdForTournament(source, sourceEventId);

  const { error } = await client.from('slates').upsert(
    {
      id: slateId,
      competition_id: ACTIVE_COMPETITION_ID,
      name: event.name,
      is_active: false,
      source,
      source_event_id: sourceEventId,
      tournament_name: event.name,
      starts_at: event.startsAt,
      ends_at: event.endsAt ?? null,
      created_at: timestamp,
      updated_at: timestamp,
    },
    { onConflict: 'id' },
  );
  throwIfError(error, 'Could not ensure tournament slate');

  return calendarEventToSlateOption(event, source);
};

const listSlatesFromSupabase = async (client: SupabaseClient): Promise<SlateOption[]> => {
  await ensureActiveSlate(client);
  const { data, error } = await client
    .from('slates')
    .select('id, competition_id, name, is_active, source, source_event_id, tournament_name, starts_at, ends_at, created_at, updated_at')
    .eq('competition_id', ACTIVE_COMPETITION_ID)
    .order('starts_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  throwIfError(error, 'Could not list slates');
  return mapSupabaseSlateRowsToOptions((data ?? []) as SupabaseSlateRow[]);
};

const loadTeamsFromSupabase = async (client: SupabaseClient, requestedSlateId?: string): Promise<FantasyTeam[]> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;
  const { data: teamRows, error: teamError } = await client
    .from('teams')
    .select('id, slate_id, name, manager, created_at, updated_at')
    .eq('slate_id', slateId)
    .order('created_at', { ascending: true });

  throwIfError(teamError, 'Could not load teams');

  if ((!teamRows || teamRows.length === 0) && slateId === ACTIVE_SLATE_ID) {
    const starterTeams = getFallbackTeams();
    await saveTeamsToSupabase(client, starterTeams);
    return starterTeams;
  }

  if (!teamRows || teamRows.length === 0) return [];

  const teamIds = teamRows.map((team) => team.id);
  const { data: playerRows, error: playerError } = await client
    .from('team_players')
    .select('id, team_id, roster_id, sort_order, created_at')
    .in('team_id', teamIds)
    .order('sort_order', { ascending: true });

  throwIfError(playerError, 'Could not load team players');

  const playersByTeam = new Map<string, SupabaseTeamPlayerRow[]>();
  for (const player of (playerRows ?? []) as SupabaseTeamPlayerRow[]) {
    playersByTeam.set(player.team_id, [...(playersByTeam.get(player.team_id) ?? []), player]);
  }

  return mapSupabaseRowsToFantasyTeams(
    (teamRows as SupabaseTeamRow[]).map((team) => ({
      ...team,
      team_players: playersByTeam.get(team.id) ?? [],
    })),
  );
};

const saveTeamsToSupabase = async (client: SupabaseClient, teams: FantasyTeam[], requestedSlateId?: string): Promise<void> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;

  const { data: existingTeams, error: existingError } = await client.from('teams').select('id').eq('slate_id', slateId);
  throwIfError(existingError, 'Could not inspect existing teams');

  const existingTeamIds = (existingTeams ?? []).map((team) => team.id as string);
  if (existingTeamIds.length > 0) {
    const { error: playerDeleteError } = await client.from('team_players').delete().in('team_id', existingTeamIds);
    throwIfError(playerDeleteError, 'Could not clear team players');
  }

  const { error: teamDeleteError } = await client.from('teams').delete().eq('slate_id', slateId);
  throwIfError(teamDeleteError, 'Could not clear teams');

  if (teams.length === 0) return;

  const { teamRows, teamPlayerRows } = fantasyTeamsToSupabaseRows(teams, slateId);
  const { error: teamInsertError } = await client.from('teams').insert(teamRows);
  throwIfError(teamInsertError, 'Could not save teams');

  if (teamPlayerRows.length > 0) {
    const { error: playerInsertError } = await client.from('team_players').insert(teamPlayerRows);
    throwIfError(playerInsertError, 'Could not save team players');
  }
};

const loadSlateExtrasFromSupabase = async (client: SupabaseClient, requestedSlateId?: string): Promise<SlateExtras> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;
  const { data: exposureRows, error: exposureError } = await client
    .from('slate_exposures')
    .select('id, slate_id, player_name, player_key, our_exposure, field_exposure, over_under, wave, made_cut_note, source_row_number, created_at')
    .eq('slate_id', slateId)
    .order('source_row_number', { ascending: true });
  throwIfError(exposureError, 'Could not load slate exposures');

  const { data: outrightRows, error: outrightError } = await client
    .from('outright_positions')
    .select('id, slate_id, player_name, back_stake, price_taken, gross_return, net_result, source_row_number, created_at')
    .eq('slate_id', slateId)
    .order('source_row_number', { ascending: true });
  throwIfError(outrightError, 'Could not load outright positions');

  return {
    exposures: mapSupabaseExposureRowsToSlateExposures((exposureRows ?? []) as SupabaseExposureRow[]),
    outrightPositions: mapSupabaseOutrightRowsToPositions((outrightRows ?? []) as SupabaseOutrightRow[]),
  };
};

const saveSlateExtrasToSupabase = async (client: SupabaseClient, extras: SlateExtras, requestedSlateId?: string): Promise<void> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;

  const { error: exposureDeleteError } = await client.from('slate_exposures').delete().eq('slate_id', slateId);
  throwIfError(exposureDeleteError, 'Could not clear slate exposures');
  const { error: outrightDeleteError } = await client.from('outright_positions').delete().eq('slate_id', slateId);
  throwIfError(outrightDeleteError, 'Could not clear outright positions');

  const exposureRows = slateExposuresToSupabaseRows(extras.exposures, slateId);
  if (exposureRows.length > 0) {
    const { error } = await client.from('slate_exposures').insert(exposureRows);
    throwIfError(error, 'Could not save slate exposures');
  }

  const outrightRows = outrightPositionsToSupabaseRows(extras.outrightPositions, slateId);
  if (outrightRows.length > 0) {
    const { error } = await client.from('outright_positions').insert(outrightRows);
    throwIfError(error, 'Could not save outright positions');
  }
};

const loadAuditLogsFromSupabase = async (client: SupabaseClient, requestedSlateId?: string): Promise<SlateAuditLog[]> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;
  const { data, error } = await client
    .from('upload_audit_logs')
    .select('id, slate_id, action, source, message, team_count, unique_player_count, exposure_count, outright_count, created_at')
    .eq('slate_id', slateId)
    .order('created_at', { ascending: false })
    .limit(20);

  throwIfError(error, 'Could not load audit logs');
  return mapSupabaseAuditRowsToLogs((data ?? []) as SupabaseAuditRow[]);
};

const recordAuditLogToSupabase = async (client: SupabaseClient, input: SlateAuditInput, requestedSlateId?: string): Promise<void> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;
  const summary = summarizeSlateState(input.teams, input.extras);
  const { error } = await client.from('upload_audit_logs').insert({
    id: createId('audit-log'),
    slate_id: slateId,
    action: input.action,
    source: input.source,
    message: input.message,
    ...summary,
    created_at: nowIso(),
  });

  throwIfError(error, 'Could not record audit log');
};

const createSlateSnapshotInSupabase = async (client: SupabaseClient, reason: string, requestedSlateId?: string): Promise<SlateSnapshot> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;
  const [teams, extras] = await Promise.all([loadTeamsFromSupabase(client, slateId), loadSlateExtrasFromSupabase(client, slateId)]);
  const summary = summarizeSlateState(teams, extras);
  const row = {
    id: createId('slate-snapshot'),
    slate_id: slateId,
    reason,
    ...summary,
    teams_json: teams,
    exposures_json: extras.exposures,
    outright_positions_json: extras.outrightPositions,
    created_at: nowIso(),
  };

  const { data, error } = await client
    .from('slate_snapshots')
    .insert(row)
    .select('id, slate_id, reason, team_count, unique_player_count, exposure_count, outright_count, teams_json, exposures_json, outright_positions_json, created_at')
    .single();

  throwIfError(error, 'Could not create slate snapshot');
  return mapSupabaseSnapshotRowsToSnapshots([data as SupabaseSnapshotRow])[0];
};

const loadSlateSnapshotsFromSupabase = async (client: SupabaseClient, requestedSlateId?: string): Promise<SlateSnapshot[]> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;
  const { data, error } = await client
    .from('slate_snapshots')
    .select('id, slate_id, reason, team_count, unique_player_count, exposure_count, outright_count, teams_json, exposures_json, outright_positions_json, created_at')
    .eq('slate_id', slateId)
    .order('created_at', { ascending: false })
    .limit(20);

  throwIfError(error, 'Could not load slate snapshots');
  return mapSupabaseSnapshotRowsToSnapshots((data ?? []) as SupabaseSnapshotRow[]);
};

const restoreSlateSnapshotInSupabase = async (client: SupabaseClient, snapshotId: string, requestedSlateId?: string): Promise<SlateSnapshotState> => {
  const slateId = !requestedSlateId || requestedSlateId === ACTIVE_SLATE_ID ? await ensureActiveSlate(client) : requestedSlateId;
  const { data, error } = await client
    .from('slate_snapshots')
    .select('id, slate_id, reason, team_count, unique_player_count, exposure_count, outright_count, teams_json, exposures_json, outright_positions_json, created_at')
    .eq('id', snapshotId)
    .single();

  throwIfError(error, 'Could not load slate snapshot');
  const snapshot = data as SupabaseSnapshotRow;
  if (snapshot.slate_id !== slateId) {
    throw new Error('Could not restore slate snapshot: snapshot belongs to a different slate');
  }

  const teams = snapshot.teams_json ?? [];
  const extras = {
    exposures: snapshot.exposures_json ?? [],
    outrightPositions: snapshot.outright_positions_json ?? [],
  };

  await saveTeamsToSupabase(client, teams, slateId);
  await saveSlateExtrasToSupabase(client, extras, slateId);

  return { teams, extras };
};

export const createSupabaseRepository = (client: SupabaseClient): TeamRepository => ({
  status: createSharedStorageStatus(),
  listSlates: () => listSlatesFromSupabase(client),
  ensureSlateForTournament: (tournament: Tournament, source: DataSourceName) => ensureTournamentSlate(client, tournament, source),
  ensureSlateForCalendarEvent: (event: TournamentCalendarEvent, source: DataSourceName) => ensureCalendarEventSlate(client, event, source),
  loadTeams: (slateId?: string) => loadTeamsFromSupabase(client, slateId),
  saveTeams: (teams: FantasyTeam[], slateId?: string) => saveTeamsToSupabase(client, teams, slateId),
  loadSlateExtras: (slateId?: string) => loadSlateExtrasFromSupabase(client, slateId),
  saveSlateExtras: (extras: SlateExtras, slateId?: string) => saveSlateExtrasToSupabase(client, extras, slateId),
  resetTeams: async (slateId?: string) => {
    const teams = getFallbackTeams();
    await saveTeamsToSupabase(client, teams, slateId);
    return teams;
  },
  loadAuditLogs: (slateId?: string) => loadAuditLogsFromSupabase(client, slateId),
  recordAuditLog: (input: SlateAuditInput, slateId?: string) => recordAuditLogToSupabase(client, input, slateId),
  createSlateSnapshot: (reason: string, slateId?: string) => createSlateSnapshotInSupabase(client, reason, slateId),
  loadSlateSnapshots: (slateId?: string) => loadSlateSnapshotsFromSupabase(client, slateId),
  restoreSlateSnapshot: (snapshotId: string, slateId?: string) => restoreSlateSnapshotInSupabase(client, snapshotId, slateId),
});
