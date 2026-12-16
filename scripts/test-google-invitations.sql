-- Run as the database owner on isolated staging after supabase-google-invitations.sql.
begin;
insert into fgt_private.invitations(email,tracker_role) values
 ('editor@example.test','editor'), ('viewer@workspace.test','viewer');

do $$
declare test record;
begin
  for test in select * from (values ('outside@example.test','google'), ('editor@example.test','email')) as t(email,provider)
  loop
    begin
      insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
      values(gen_random_uuid(),test.email,jsonb_build_object('provider',test.provider),'{"fantasy_golf_role":"editor"}');
      raise exception 'Unexpected signup';
    exception when insufficient_privilege then
      if sqlerrm <> 'Invitation required' then raise; end if;
    end;
  end loop;
end $$;

insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data,email_confirmed_at)
select id::uuid,email,'{"provider":"google"}'::jsonb,'{"fantasy_golf_role":"editor"}'::jsonb, now()
from (values ('00000000-0000-0000-0000-000000000001','Editor@example.test'),
             ('00000000-0000-0000-0000-000000000002','viewer@workspace.test')) as t(id,email);

insert into auth.identities(user_id,provider,provider_id,identity_data)
select user_id,'google',user_id::text,jsonb_build_object('sub',user_id,'email',email,'email_verified',true,
  'custom_claims', jsonb_build_object('hd',split_part(email,'@',2)))
from fgt_private.invitations where email in ('editor@example.test','viewer@workspace.test');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","amr":[{"method":"oauth"}],"app_metadata":{"fantasy_golf_role":"editor"}}',true);
do $$
begin
  if public.tracker_access() is distinct from 'editor' then raise exception 'Editor access failed'; end if;
  begin
    perform 1 from fgt_private.invitations;
    raise exception 'Invitation disclosure';
  exception when insufficient_privilege then null;
  end;
end $$;
insert into public.competitions(id,slug,name) values ('google-test','google-test','Google test');

select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","amr":[{"method":"oauth"}],"app_metadata":{"fantasy_golf_role":"viewer"}}',true);
do $$
begin
  if public.tracker_access() is distinct from 'viewer' or not exists(select from public.competitions where id='google-test')
    then raise exception 'Viewer read failed'; end if;
  update public.competitions set name='Changed' where id='google-test';
  if found then raise exception 'Viewer write succeeded'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","amr":[{"method":"password"}],"app_metadata":{"fantasy_golf_role":"editor"}}',true);
do $$
begin
  if public.tracker_access() is not null or exists(select from public.competitions where id='google-test')
    then raise exception 'Password access succeeded'; end if;
end $$;
reset role;
update fgt_private.invitations set enabled=false where email='editor@example.test';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","amr":[{"method":"oauth"}],"app_metadata":{"fantasy_golf_role":"editor"}}',true);
do $$
begin
  if public.tracker_access() is not null or exists(select from public.competitions where id='google-test')
    then raise exception 'Revoked session retained access'; end if;
end $$;
rollback;
