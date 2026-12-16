-- For a disposable database only, after loading the base schema and atomic write SQL.
begin;
insert into public.competitions (id, slug, name) values ('fixture', 'fixture', 'Fixture');
insert into public.slates (id, competition_id, name) values ('a', 'fixture', 'A'), ('b', 'fixture', 'B');
insert into public.teams (id, slate_id, name, manager) values ('a__old', 'a', 'Old', 'Manager'), ('b__old', 'b', 'Other', 'Manager');
insert into public.team_players (id, team_id, roster_id, sort_order) values ('old-player', 'a__old', 'old', 0);

do $$
declare
  replacement jsonb := '[{"id":"a__new","name":"New","manager":"Manager","created_at":"2026-01-01","updated_at":"2026-01-01"}]';
begin
  begin
    perform public.replace_slate_teams('a', replacement, '[{"id":"bad","team_id":"a__new","sort_order":0,"created_at":"2026-01-01"}]');
    raise exception 'Expected NOT NULL violation';
  exception when not_null_violation then
    null;
  end;
  if not exists (select from public.team_players where id = 'old-player')
     or exists (select from public.teams where id = 'a__new') then
    raise exception 'Failed replacement was not rolled back';
  end if;

  perform public.replace_slate_teams('a', replacement, '[{"id":"new-player","team_id":"a__new","roster_id":"new","sort_order":0,"created_at":"2026-01-01"}]');
  if not exists (select from public.team_players where id = 'new-player')
     or exists (select from public.teams where id = 'a__old') then
    raise exception 'Successful replacement did not replace the complete roster';
  end if;

  perform public.replace_slate_teams('a', '[]', '[]');
  if exists (select from public.teams where slate_id = 'a')
     or not exists (select from public.teams where id = 'b__old') then
    raise exception 'Empty replacement failed to clear only the requested slate';
  end if;
end;
$$;

rollback;
