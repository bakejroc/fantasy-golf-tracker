# Learning Log

## Phase 2 Changes

- Added a data source selector for Mock and ESPN Live.
- Kept mock data as the safe fallback and demo mode.
- Added a real ESPN source that tries direct browser fetch first and a Netlify Function proxy second.
- Added an ESPN adapter that normalizes raw ESPN JSON into the existing `Tournament` and `Player` types.
- Added player matching so stored fantasy roster IDs can connect to live leaderboard rows.
- Updated the leaderboard and team cards so unmatched players are visible and score zero instead of disappearing.
- Added fixture-backed tests for ESPN normalization and player matching.

## Phase 3 Changes

- Added browser-side `.xlsx` upload for weekly DraftKings lineup workbooks.
- Added a pure lineup import parser that turns worksheet rows into preview rows and valid lineups.
- Added an import preview before saving anything to LocalStorage.
- Added append and replace import actions.
- Stored imported golfer names in the existing `FantasyTeam.golferIds` field so the existing matching system can resolve them against Mock or ESPN Live data.
- Added tests for valid rows, skipped header rows, empty rows, malformed rows, team conversion, and imported-name matching.

## Phase 3.5 Changes

- Added a sticky app shell with tab navigation for Dashboard, Teams, Players, and Upload.
- Added persistent light/dark mode with a top-bar toggle.
- Added dashboard summary cards, a top 10 individual leaderboard widget, and a top 3 fantasy teams widget.
- Added a searchable/sortable player leaderboard.
- Added a player detail modal with DK points, round summaries, and hole-level rows where source data provides them.
- Added Tailwind and PostCSS config files so Tailwind classes compile into production CSS.
- Restyled existing upload, team, player picker, data status, and leaderboard panels for mobile and dark mode.
- Added dashboard helper tests.

## Phase 4 Changes

- Added the Supabase browser client dependency.
- Added typed storage models for `Competition`, `Slate`, `Team`, and `TeamPlayer`.
- Added a team repository layer so `App.tsx` no longer talks directly to LocalStorage.
- Added a LocalStorage repository as the safe fallback.
- Added a Supabase repository that loads and saves the shared active slate.
- Added storage status messaging in the Data Status panel.
- Made ESPN Live the default data source while keeping Mock selectable.
- Added `docs/supabase-schema.sql` with the proposed Supabase tables.
- Added repository mapping tests so Supabase rows can round-trip into the existing `FantasyTeam` model.

## Phase 5 Changes

- Reworked the UI into a trading-dashboard style layout inspired by the supplied HTML prototype.
- Added a sticky top navigation and mobile bottom navigation with Dashboard, Players, Teams, and Exposure pages.
- Moved workbook upload out of a standalone tab and into the Teams page as a secondary workflow.
- Added a Dashboard hero with real slate metrics: selections tracked, fantasy teams, matched percentage, and scoring source.
- Added a risk pulse section powered by real team/player state.
- Added a Players table with fantasy exposure fields and a polished player details drawer.
- Added an Exposure page with a fantasy exposure table and an import-ready outright book shell.
- Added the `OutrightPosition` type for future betting import work.
- Added pure exposure helpers and tests.

## Phase 6 Changes

- Added tournament-aware slate metadata so Supabase can store teams by selected tournament slate.
- Added a Slate selector to the Data Status panel.
- Refactored the team repository so Supabase can list slates, create/reuse a slate for the current ESPN tournament, and load/save teams by slate ID.
- Kept LocalStorage fallback intentionally simple with one local browser slate.
- Hid the legacy `Current Slate` from the normal selector while leaving the old Supabase row intact.
- Added tests for slate helper functions and Supabase slate row mapping.
- Updated the Supabase schema doc with nullable slate metadata columns.

## Phase 6.5 Changes

- Extended workbook upload so Sheet 1 still imports lineups while Sheet 2 imports exposure and outright book data.
- Added a pure Sheet 2 parser that finds headers case-insensitively and supports aliases like `Proj Own%`, `Over/Under%`, `EXC Price`, `Stake`, and `To Win`.
- Added `SlateExposure` and expanded `OutrightPosition` so ownership, wave notes, made-cut notes, gross return, and net result can be saved per slate.
- Added LocalStorage fallback keys for slate exposures and outright positions.
- Added Supabase repository methods for loading and replacing slate extras.
- Added Supabase schema tables for `slate_exposures` and `outright_positions`.
- Wired imported field ownership and O/U into the Players and Exposure pages.
- Populated the Exposure page with imported exposure rows even when a player is not used by our teams.
- Added outright summary cards for total staked, best backed result, worst backed result, and unbacked winner result.
- Added tests for Sheet 2 parsing, outright netting, exposure helper merging, and Supabase mapping.

## Phase 7 Changes

- Added ESPN 2026 PGA calendar normalization so the app can list real tournament names, dates, and event IDs.
- Added a Teams-page Slate Manager with search and Past / Current / Upcoming filters.
- Added Supabase slate creation/reuse from ESPN calendar metadata, so uploads target the selected tournament instead of a vague current slate.
- Added event-specific ESPN leaderboard loading by tournament date/id, with a graceful unavailable state when ESPN does not return historical leaderboard data.
- Added shared-slate replace confirmation so replacing a tournament slate explicitly warns about teams, Sheet 2 exposures, and outright positions.
- Saved the last selected tournament event in LocalStorage as a browser preference while keeping shared slate data in Supabase.
- Added helper tests for calendar parsing, slate IDs, tournament filtering, and shared upload guardrails.

## Beginner Concepts

### Adapter Pattern

An adapter converts one shape of data into another. ESPN has its own JSON format, but the app already understands `Tournament` and `Player`. The ESPN adapter sits in the middle so React and scoring do not need to know ESPN-specific details.

### CORS

CORS is a browser safety rule. ESPN may allow server-to-server requests but block browser-to-ESPN requests. When that happens, the app can call a Netlify Function, and the function calls ESPN from the server side.

### Netlify Function

A Netlify Function is a small serverless backend endpoint deployed with the site. Here it works as a lightweight proxy for ESPN data and requires no API key.

### Normalization

Normalization means turning source-specific data into a consistent internal shape. Mock and ESPN data both become the same `Tournament` object before the UI sees them.

### Player Matching

Fantasy teams are stored in LocalStorage as player IDs. Live ESPN rows may use different IDs, so the app tries several matching strategies: exact app ID, ESPN source ID, normalized name, and aliases.

### Fixtures

A fixture is saved sample API data used in tests. It lets us test ESPN parsing without depending on the live ESPN endpoint during every test run.

### Preview Before Save

The upload flow previews parsed spreadsheet rows before changing LocalStorage. This is safer for users because malformed rows can be spotted before replacing the current slate.

### Lazy Loading

The `xlsx` parser is loaded only when a user uploads a workbook. This keeps the main app bundle smaller and avoids making every visitor download spreadsheet parsing code immediately.

### Component Composition

The UI is now split into smaller pieces like `AppShell`, `StatCard`, `DashboardHome`, `PlayerLeaderboard`, and `PlayerDetail`. This keeps each component focused and makes future pages easier to add.

### State-Driven Tabs

The app does not use a router yet. Instead, React state stores the active tab and conditionally renders the matching view. This is simpler for a single-page learning project and can be upgraded later.

### Theme Persistence

The theme toggle stores `light` or `dark` in LocalStorage and applies a `dark` class to the document. Tailwind's `dark:` classes then style the interface intentionally for dark mode.

### Design Decisions

The UI is shaped like a sports analytics dashboard: compact cards, strong leaderboard hierarchy, sticky navigation, and clear data status. The app avoids auth, database work, league sharing, and other product features for now.

### Repository Pattern

A repository is a small layer that hides where data is stored. React can call `loadTeams` or `saveTeams` without knowing whether the data lives in Supabase or LocalStorage. This keeps the UI simple and makes storage easier to change later.

### Vite Environment Variables

Browser code cannot read every server environment variable. Vite only exposes variables that start with `VITE_`, so Supabase uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

### Supabase Tables

The Phase 4 database shape separates the contest idea into `competitions`, `slates`, `teams`, and `team_players`. The current UI still uses one active slate, but this structure leaves room for future weekly slates and competitions without rewriting the app again.

### LocalStorage Fallback

If Supabase is not configured, or if a Supabase load/save fails, the app falls back to LocalStorage. This protects Netlify deploys and local development because missing database credentials do not break the app.

### Phase 4 Limitation

There is still no auth. Supabase storage is shared, but not permissioned. That is acceptable for the small syndicate MVP and should be tightened before a public launch.

### Trading Dashboard UI

The Phase 5 UI borrows the structure and feel of the prototype, but it is implemented as React components with Tailwind classes. That means the app still uses live ESPN/mock data, Supabase/LocalStorage teams, workbook import, and the existing scoring engine instead of static prototype rows.

### Exposure Calculation

Our exposure is calculated from matched fantasy teams. If Rory appears on 6 of 10 teams, his exposure is 60%. Unmatched spreadsheet names are not counted as player exposure because the app does not know which live player they represent yet.

### Outright Book Shell

The outright book is intentionally empty for now. The typed model exists so a future phase can import betting positions from Excel or an API without redesigning the page.

### Tournament-Aware Slate

A slate is the set of fantasy teams for a specific contest context. In Phase 6, Supabase can store a slate for the current ESPN tournament and the UI now prefers tournament-named slates. The old shared `Current Slate` remains in the database as legacy data, but it is hidden from the normal selector to avoid confusing last week's teams with this week's tournament.

### Nullable Migration

The Phase 6 Supabase columns are nullable. That matters because the existing `Current Slate` row was created before tournament metadata existed, and we do not want to break old data during a schema upgrade.

### Shared Slate Safety

The dashboard demo reset is disabled when Supabase shared storage is active. In a shared app, one browser can overwrite what everyone sees, so destructive demo tools need stronger protection than they do in LocalStorage-only mode.

### Scheduled Players And Projected Placement

Golf leaderboards can list players before they tee off. Those players now use a `scheduled` status and score zero until they start. During a live tournament, leaderboard position points are still included but labeled as projected, because final DraftKings placement points are not locked until the tournament is complete.

### Tee Time Data

The player model can now carry tee time, start tee, group id, and round status fields. The Players page shows a tee-time panel only when the selected source provides those fields. This keeps the UI honest: unavailable data gets a clear empty state rather than fake groupings.

### Sheet 2 As Slate Extras

Lineups are teams, but exposure and outright bets describe the slate as a whole. Phase 6.5 stores those as "slate extras" so changing tournament slates also changes the ownership and betting context.

### Header Aliases

Spreadsheet headers can vary slightly week to week. The Sheet 2 parser normalizes header text and accepts aliases, which lets `Proj Own%`, `Field Exp`, or similar labels point to the same internal field.

### Excel Percentages

Excel often stores `65%` as the number `0.65`. The parser converts values under `1` into percentages for display, so `0.65` becomes `65%`.

### Outright Netting

Only one outright bet can win. If one golfer wins, every other stake loses. The app calculates `net if wins` by subtracting total slate stakes from that golfer's gross return.

### Replace-On-Upload Extras

Every successful workbook upload replaces the selected slate's Sheet 2 exposure and outright rows. That avoids mixing last week's ownership or betting positions into this week's tournament.

### Tournament Calendar

ESPN's scoreboard response includes a season calendar with tournament IDs and dates. Phase 7 normalizes that source data into small app events so the UI can search tournaments without hardcoding this year's schedule.

### Tournament-First Slates

A tournament slate is now created from the ESPN event ID. That gives stable IDs like `slate-espn-401811949`, so Charles Schwab lineups and CJ Cup lineups live in different Supabase rows.

### Graceful Historical Loading

Historical leaderboards are less reliable than the current live scoreboard. The app now separates slate management from leaderboard availability: even if ESPN cannot load old scores, the selected tournament can still store teams, ownership, and outrights.

### Confirmation Before Shared Replace

Replacing a shared slate is destructive for everyone using the site. The importer now asks for confirmation before replacing teams plus Sheet 2 data, and the message names the target tournament.

### Phase 8 Admin Safety

Shared Supabase slates are now read-only by default in the UI. Admin mode uses `VITE_ADMIN_PASSCODE` and a session-only browser unlock to allow workbook uploads, slate replacement, manual team edits, deletes, and golfer add/remove actions. LocalStorage fallback remains editable without admin unlock.

This admin passcode is operational safety, not real security. Vite variables are included in browser code, so proper security still requires a future Supabase Auth and Row Level Security phase.

### Audit Logs And Snapshots

Phase 8 adds `upload_audit_logs` and `slate_snapshots` to the Supabase schema. Audit logs record what changed, the source of the change, and counts for teams, unique players, exposure rows, and outright positions. Snapshots store a full slate copy before destructive workbook replacement, so an admin can restore a previous slate if the wrong workbook is uploaded.

## Commands To Run

```bash
npm test
npm run build
```

If those pass locally, commit and push so Netlify can deploy the latest phase.
