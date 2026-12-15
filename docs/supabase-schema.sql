-- Fresh private staging database. Install the atomic functions and private policies next.
begin;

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

create table if not exists public.slate_exposures (
  id text primary key,
  slate_id text not null references public.slates(id) on delete cascade,
  player_name text not null,
  player_key text not null,
  our_exposure numeric,
  field_exposure numeric,
  over_under numeric,
  wave text,
  made_cut_note text,
  source_row_number integer,
  created_at timestamptz not null default now()
);

create index if not exists slate_exposures_slate_idx
  on public.slate_exposures (slate_id);

create table if not exists public.outright_positions (
  id text primary key,
  slate_id text not null references public.slates(id) on delete cascade,
  player_name text not null,
  back_stake numeric not null,
  price_taken numeric not null,
  gross_return numeric not null,
  net_result numeric not null,
  source_row_number integer,
  created_at timestamptz not null default now()
);

create index if not exists outright_positions_slate_idx
  on public.outright_positions (slate_id);

create table if not exists public.upload_audit_logs (
  id text primary key,
  slate_id text not null references public.slates(id) on delete cascade,
  action text not null,
  source text not null,
  message text not null,
  team_count integer not null default 0,
  unique_player_count integer not null default 0,
  exposure_count integer not null default 0,
  outright_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists upload_audit_logs_slate_created_idx
  on public.upload_audit_logs (slate_id, created_at desc);

create table if not exists public.slate_snapshots (
  id text primary key,
  slate_id text not null references public.slates(id) on delete cascade,
  reason text not null,
  team_count integer not null default 0,
  unique_player_count integer not null default 0,
  exposure_count integer not null default 0,
  outright_count integer not null default 0,
  teams_json jsonb not null default '[]'::jsonb,
  exposures_json jsonb not null default '[]'::jsonb,
  outright_positions_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists slate_snapshots_slate_created_idx
  on public.slate_snapshots (slate_id, created_at desc);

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

-- New tables deny access until the private role policies are installed.
alter table public.competitions enable row level security;
alter table public.slates enable row level security;
alter table public.teams enable row level security;
alter table public.team_players enable row level security;
alter table public.slate_exposures enable row level security;
alter table public.outright_positions enable row level security;
alter table public.upload_audit_logs enable row level security;
alter table public.slate_snapshots enable row level security;

commit;
