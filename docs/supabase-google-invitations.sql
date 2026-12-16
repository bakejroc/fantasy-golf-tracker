-- One-time setup on a dedicated, empty staging project after supabase-private-shared.sql.
-- Applies to ALL new Supabase Auth users in this project. Configure Google last.
begin;
do $$
begin
  if exists (select from auth.users) then
    raise exception 'Google invitation setup requires a fresh Auth project';
  end if;
end $$;

create schema fgt_private;
revoke all on schema fgt_private from public, anon, authenticated;
create table fgt_private.invitations (
  email text primary key check (email = lower(trim(email)) and email like '%_@_%._%'),
  tracker_role text not null check (tracker_role in ('viewer','editor')),
  user_id uuid unique,
  enabled boolean not null default true
);
alter table fgt_private.invitations enable row level security;
revoke all on table fgt_private.invitations from public, anon, authenticated;

-- Bind an invitation once. Never infer a grant from editable profile metadata.
create function fgt_private.claim_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  invited_role text;
begin
  if new.raw_app_meta_data ->> 'provider' = 'google' and not coalesce(new.is_anonymous,false) then
    update fgt_private.invitations
      set user_id = new.id
      where email = lower(new.email) and enabled and user_id is null
      returning tracker_role into invited_role;
  end if;
  if invited_role is null then
    raise exception 'Invitation required' using errcode = '42501';
  end if;
  new.raw_app_meta_data := new.raw_app_meta_data || jsonb_build_object('fantasy_golf_role', invited_role);
  return new;
end $$;
revoke all on function fgt_private.claim_invitation() from public, anon, authenticated;
create trigger fgt_claim_invitation before insert on auth.users
  for each row execute function fgt_private.claim_invitation();

-- A stale JWT cannot outlive revocation or a role change. Require a Google
-- identity with the original email and an OAuth session, including after refresh.
create function fgt_private.current_role_for_tracker() returns text
language sql stable security definer set search_path = '' as $$
  select i.tracker_role
  from fgt_private.invitations i
  join auth.users u on u.id = i.user_id
  where i.enabled and i.user_id = auth.uid()
    and not u.is_anonymous and u.email_confirmed_at is not null
    and lower(u.email) = i.email
    and u.raw_app_meta_data ->> 'provider' = 'google'
    and u.raw_app_meta_data ->> 'fantasy_golf_role' = i.tracker_role
    and auth.jwt() -> 'app_metadata' ->> 'fantasy_golf_role' = i.tracker_role
    and auth.jwt() -> 'amr' @> '[{"method":"oauth"}]'::jsonb
    and exists (
      select from auth.identities g where g.user_id = u.id and g.provider = 'google'
        and lower(g.identity_data ->> 'email') = i.email
        and g.identity_data ->> 'email_verified' = 'true'
        and (i.email like '%@gmail.com' or coalesce(g.identity_data #>> '{custom_claims,hd}', '') <> '')
    )
$$;
revoke all on function fgt_private.current_role_for_tracker() from public, anon;
grant usage on schema fgt_private to authenticated;
grant execute on function fgt_private.current_role_for_tracker() to authenticated;

create function public.tracker_access() returns text
language sql stable security invoker set search_path = '' as $$
  select fgt_private.current_role_for_tracker()
$$;
revoke all on function public.tracker_access() from public, anon;
grant execute on function public.tracker_access() to authenticated;

do $$
declare rel text;
begin
  foreach rel in array array['competitions','slates','teams','team_players','slate_exposures',
                             'outright_positions','upload_audit_logs','slate_snapshots'] loop
    if not exists (select from pg_policies where schemaname='public' and tablename=rel
                    and policyname='fgt_private_editor') then
      raise exception 'Missing tracker policies on %', rel;
    end if;
    execute format('create policy fgt_google_member on public.%I as restrictive for all to authenticated
      using ((select fgt_private.current_role_for_tracker()) is not null)
      with check ((select fgt_private.current_role_for_tracker()) is not null)', rel);
  end loop;
end $$;
commit;
