-- STAGING FIRST. Apply after the base schema and atomic roster RPC, before exposing a client.
-- One private group: invited viewers see only slates and lineups, editors see and edit all tracker data.
-- Manage fantasy_golf_role in trusted app_metadata (viewer/editor), never in user_metadata.
begin;
do $$
declare
  rel text;
  existing text;
  viewer_tables constant text[] := array['competitions','slates','teams','team_players'];
  all_tables constant text[] := viewer_tables || array['slate_exposures','outright_positions','upload_audit_logs','slate_snapshots'];
  editor constant text := $role$((select auth.uid()) is not null and coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') = 'false' and (select auth.jwt() -> 'app_metadata' ->> 'fantasy_golf_role') = 'editor')$role$;
  reader constant text := $role$((select auth.uid()) is not null and coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') = 'false' and (select auth.jwt() -> 'app_metadata' ->> 'fantasy_golf_role') in ('viewer','editor'))$role$;
begin
  foreach rel in array all_tables loop
    select pol.policyname into existing from pg_catalog.pg_policies pol
      where pol.schemaname = 'public' and pol.tablename = rel
        and pol.policyname not in ('fgt_private_read','fgt_private_editor')
      limit 1;
    if found then
      raise exception 'Unexpected policy on %. Review and remove incompatible policies in a separate approved change.', rel;
    end if;
    execute format('alter table public.%I enable row level security', rel);
    execute format('revoke all privileges on table public.%I from public, anon, authenticated', rel);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', rel);
    execute format('drop policy if exists fgt_private_read on public.%I', rel);
    execute format('drop policy if exists fgt_private_editor on public.%I', rel);
    execute format('create policy fgt_private_editor on public.%I for all to authenticated using (%s) with check (%s)', rel, editor, editor);
    if rel = any(viewer_tables) then
      execute format('create policy fgt_private_read on public.%I for select to authenticated using (%s)', rel, reader);
    end if;
  end loop;
end
$$;
revoke all on function public.replace_slate_teams(text,jsonb,jsonb) from public, anon;
grant execute on function public.replace_slate_teams(text,jsonb,jsonb) to authenticated;
revoke all on function public.replace_slate_workbook(text,jsonb,jsonb,jsonb,jsonb) from public, anon;
grant execute on function public.replace_slate_workbook(text,jsonb,jsonb,jsonb,jsonb) to authenticated;
commit;
