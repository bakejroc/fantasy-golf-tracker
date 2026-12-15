-- Disposable database only. Pass after base schema, atomic RPC and private policies.
begin;
insert into public.competitions (id,slug,name) values ('fixture-competition','fixture-competition','Launch rehearsal');
insert into public.slates (id,competition_id,name,source,source_event_id)
values ('fixture-opener','fixture-competition','The American Express','espn','401916371'),
       ('fixture-other','fixture-competition','Different event','espn','different');
insert into public.teams (id,slate_id,name,manager) values ('fixture-other-team','fixture-other','Keep me','Fixture');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","app_metadata":{"fantasy_golf_role":"editor"}}',true);
select public.replace_slate_teams('fixture-opener',
 '[{"id":"fixture-team","name":"First 2027 lineup","manager":"Fixture","created_at":"2027-01-21","updated_at":"2027-01-21"}]',
 '[{"id":"aa","team_id":"fixture-team","roster_id":"a","sort_order":0,"created_at":"2027-01-21"},
   {"id":"ab","team_id":"fixture-team","roster_id":"b","sort_order":1,"created_at":"2027-01-21"},
   {"id":"ac","team_id":"fixture-team","roster_id":"c","sort_order":2,"created_at":"2027-01-21"},
   {"id":"ad","team_id":"fixture-team","roster_id":"d","sort_order":3,"created_at":"2027-01-21"},
   {"id":"ae","team_id":"fixture-team","roster_id":"e","sort_order":4,"created_at":"2027-01-21"},
   {"id":"af","team_id":"fixture-team","roster_id":"f","sort_order":5,"created_at":"2027-01-21"}]');
insert into public.slate_exposures(id,slate_id,player_name,player_key)
values ('fixture-exposure','fixture-opener','Fixture only','fixture');

select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","app_metadata":{"fantasy_golf_role":"viewer"}}',true);
do $$
begin
  if (select count(*) from public.team_players where team_id = 'fixture-team') <> 6
     or not exists (select from public.teams where id='fixture-other-team') then
    raise exception 'Viewer readback failed or wrong slate changed';
  end if;
  if exists (select from public.slate_exposures where id='fixture-exposure') then
    raise exception 'Lineup-only viewer must not see the exposure sheet';
  end if;
  begin
    perform public.replace_slate_teams('fixture-opener','[]','[]');
    raise exception 'Viewer unexpectedly ran the editor write';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000003","user_metadata":{"fantasy_golf_role":"editor"}}',true);
do $$
begin
  if exists (select from public.teams where id='fixture-team') then
    raise exception 'Uninvited login unexpectedly sees a team';
  end if;
end $$;

reset role;
set local role anon;
do $$
begin
  begin
    perform 1 from public.teams limit 1;
    raise exception 'Anonymous table access should be denied';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
rollback;
