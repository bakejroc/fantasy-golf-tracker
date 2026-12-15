-- Install after docs/supabase-schema.sql and before publishing the new client.
-- This is an atomicity change, not authorization. The invoker retains existing
-- table permissions and RLS. Review actual access rules before any deployment.
begin;

create or replace function public.replace_slate_teams(
  target_slate_id text,
  replacement_teams jsonb,
  replacement_players jsonb
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and (
    (select auth.uid()) is null
    or (select auth.jwt() -> 'app_metadata' ->> 'fantasy_golf_role') is distinct from 'editor'
  ) then
    raise exception 'Only a tracker editor can replace rosters' using errcode = '42501';
  end if;
  if jsonb_typeof(replacement_teams) is distinct from 'array'
     or jsonb_typeof(replacement_players) is distinct from 'array' then
    raise exception 'Replacement teams and players must be arrays' using errcode = '22023';
  end if;

  -- Serialize writers using this function on the same slate.
  perform pg_advisory_xact_lock(hashtextextended('fantasy-golf:saved-teams:' || target_slate_id, 0));
  perform 1 from public.slates where id = target_slate_id;
  if not found then
    raise exception 'Slate unavailable' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(replacement_players) as player(team_id text)
    where not exists (
      select 1
      from jsonb_to_recordset(replacement_teams) as team(id text)
      where team.id = player.team_id
    )
  ) then
    raise exception 'Every replacement player must belong to a replacement team' using errcode = '22023';
  end if;

  -- The existing team_players foreign key cascades deletes within this statement.
  delete from public.teams where slate_id = target_slate_id;

  insert into public.teams (id, slate_id, name, manager, created_at, updated_at)
    select id, target_slate_id, name, manager, created_at, updated_at
    from jsonb_to_recordset(replacement_teams)
      as team(id text, name text, manager text, created_at timestamptz, updated_at timestamptz);

  insert into public.team_players (id, team_id, roster_id, sort_order, created_at)
    select id, team_id, roster_id, sort_order, created_at
    from jsonb_to_recordset(replacement_players)
      as player(id text, team_id text, roster_id text, sort_order integer, created_at timestamptz);
end;
$$;

revoke all on function public.replace_slate_teams(text, jsonb, jsonb) from public;
grant execute on function public.replace_slate_teams(text, jsonb, jsonb) to authenticated;
commit;
