-- Fantasy Golf Tracker Phase 4 schema
-- Run this in the Supabase SQL editor.
-- Phase 4 intentionally has no auth, so this schema is for a trusted small-group MVP.

create table if not exists public.competitions (
  id text primary key,
  slug text unique not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.slates (
  id text primary key,
  competition_id text not null references public.competitions(id) on delete cascade,
  name text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists slates_competition_active_idx
  on public.slates (competition_id, is_active);

create table if not exists public.teams (
  id text primary key,
  slate_id text not null references public.slates(id) on delete cascade,
  name text not null,
  manager text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teams_slate_idx
  on public.teams (slate_id);

create table if not exists public.team_players (
  id text primary key,
  team_id text not null references public.teams(id) on delete cascade,
  roster_id text not null,
  sort_order integer not null,
  created_at timestamptz not null default now()
);

create index if not exists team_players_team_order_idx
  on public.team_players (team_id, sort_order);

-- Phase 6 tournament-aware slate metadata.
-- These columns are nullable so existing Phase 4 slates remain valid.

alter table public.slates
  add column if not exists source text,
  add column if not exists source_event_id text,
  add column if not exists tournament_name text,
  add column if not exists starts_at timestamptz,
  add column if not exists ends_at timestamptz;

create index if not exists slates_source_event_idx
  on public.slates (source, source_event_id);

-- Optional admin cleanup:
-- Phase 6 hides the original generic current slate from the app UI.
-- Do not run this unless you intentionally want to remove that legacy slate and its teams.
--
-- delete from public.slates
-- where id = 'fantasy-golf-tracker-current-slate';

-- Phase 4 setup note:
-- If Row Level Security is disabled, the anon key can read/write these tables.
-- If you enable RLS before auth exists, use temporary permissive policies like below.
-- They are convenient for the syndicate MVP, but not appropriate for a public app.

-- alter table public.competitions enable row level security;
-- alter table public.slates enable row level security;
-- alter table public.teams enable row level security;
-- alter table public.team_players enable row level security;

-- create policy "temporary anon access competitions" on public.competitions for all using (true) with check (true);
-- create policy "temporary anon access slates" on public.slates for all using (true) with check (true);
-- create policy "temporary anon access teams" on public.teams for all using (true) with check (true);
-- create policy "temporary anon access team players" on public.team_players for all using (true) with check (true);
