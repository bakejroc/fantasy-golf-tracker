import type { SupabaseClient } from '@supabase/supabase-js';
import type { FantasyTeam } from '../data/types';
import { getFallbackTeams } from './localStorage';
import type { StorageStatus, TeamRepository } from './types';

export const ACTIVE_COMPETITION_ID = 'fantasy-golf-tracker-default';
export const ACTIVE_COMPETITION_SLUG = 'fantasy-golf-tracker-default';
export const ACTIVE_SLATE_ID = 'fantasy-golf-tracker-current-slate';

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

interface SupabaseTeamWithPlayers extends SupabaseTeamRow {
  team_players?: SupabaseTeamPlayerRow[];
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

export const mapSupabaseRowsToFantasyTeams = (rows: SupabaseTeamWithPlayers[]): FantasyTeam[] =>
  rows.map((team) => ({
    id: team.id,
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
      id: team.id,
      slate_id: slateId,
      name: team.name,
      manager: team.manager,
      created_at: team.createdAt,
      updated_at: team.updatedAt,
    })),
    teamPlayerRows: teams.flatMap((team) =>
      team.golferIds.map((rosterId, index) => ({
        id: createId('team-player'),
        team_id: team.id,
        roster_id: rosterId,
        sort_order: index,
        created_at: insertedAt,
      })),
    ),
  };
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

const loadTeamsFromSupabase = async (client: SupabaseClient): Promise<FantasyTeam[]> => {
  const slateId = await ensureActiveSlate(client);
  const { data: teamRows, error: teamError } = await client
    .from('teams')
    .select('id, slate_id, name, manager, created_at, updated_at')
    .eq('slate_id', slateId)
    .order('created_at', { ascending: true });

  throwIfError(teamError, 'Could not load teams');

  if (!teamRows || teamRows.length === 0) {
    const starterTeams = getFallbackTeams();
    await saveTeamsToSupabase(client, starterTeams);
    return starterTeams;
  }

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

const saveTeamsToSupabase = async (client: SupabaseClient, teams: FantasyTeam[]): Promise<void> => {
  const slateId = await ensureActiveSlate(client);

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

export const createSupabaseRepository = (client: SupabaseClient): TeamRepository => ({
  status: createSharedStorageStatus(),
  loadTeams: () => loadTeamsFromSupabase(client),
  saveTeams: (teams: FantasyTeam[]) => saveTeamsToSupabase(client, teams),
  resetTeams: async () => {
    const teams = getFallbackTeams();
    await saveTeamsToSupabase(client, teams);
    return teams;
  },
});
