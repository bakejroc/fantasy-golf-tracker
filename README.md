# Fantasy Golf Tracker

Fantasy golf tracker built with Vite, React, TypeScript, Tailwind, Vitest, Supabase-ready shared storage, LocalStorage fallback, ESPN data, and Netlify.

## What It Does

- Create, edit, and delete fantasy teams.
- Add or remove golfers from each team.
- Persist teams in shared Supabase storage when configured, or browser LocalStorage as a fallback.
- Score golfers with isolated DraftKings fantasy golf logic.
- Show a polished leaderboard with team points, player points, position, score, thru, status, and active/cut/withdrawn counts.
- Use normalized tournament data so mock, PGA Tour, or ESPN sources can share one UI contract.
- Switch between Mock mode and ESPN Live mode.
- Match stored fantasy roster IDs to live leaderboard players by ID, ESPN source ID, normalized name, or alias fallback.
- Show unmatched fantasy players instead of silently dropping them from team totals.
- Upload a weekly DraftKings `.xlsx` lineup workbook, preview parsed lineups, and import them as fantasy teams.
- Use a polished dashboard with tabs for Dashboard, Players, Teams, and Exposure.
- Search/sort the individual player leaderboard and open player detail views.
- Toggle persistent light/dark mode.
- Use a trading-dashboard style interface with Dashboard, Players, Teams, and Exposure pages.
- View fantasy exposure based on the uploaded/shared team slate.
- Import Sheet 2 exposure, field ownership, O/U leverage, wave notes, and outright bets from the weekly workbook.
- Net outright bets correctly by subtracting total slate stakes from each possible winner's gross return.

## Run Locally

```bash
npm install
npm run dev
```

Vite will print a local URL, usually `http://localhost:5173`.

## Test

```bash
npm test
```

The scoring tests live in `src/scoring/draftKings.test.ts`.

## Build

```bash
npm run build
```

The production files are emitted to `dist/`.

## Deploy To Netlify

1. Push the repo to GitHub.
2. In Netlify, choose **Add new site** then **Import an existing project**.
3. Connect `bakejroc/fantasy-golf-tracker`.
4. Use build command `npm run build`.
5. Use publish directory `dist`.
6. Deploy.

The included `netlify.toml` configures the same build settings and a single-page-app redirect.

## Data Notes

Mock mode uses realistic local data and remains the fallback/demo path.

ESPN Live mode is the default data source and fetches `https://site.api.espn.com/apis/site/v2/sports/golf/pga/scoreboard`. If browser CORS blocks the direct fetch, the app retries through the Netlify Function at `/.netlify/functions/espnLeaderboard`.

Raw ESPN data is never read directly by React components. It flows through an adapter first:

```text
Raw ESPN response -> ESPN adapter -> normalized Tournament -> scoring/UI
```

This keeps the UI stable if the data source changes later.

## Mock Vs ESPN Live

Use the **Data source** panel in the app:

- **Mock**: stable demo data, useful when live data is unavailable.
- **ESPN Live**: current ESPN PGA leaderboard data, normalized into the same internal shape.

If ESPN is down, blocked, or returns an unexpected shape, the error appears in the Data Status panel.

## Shared Team Storage

Phase 4 adds a repository layer between React and team storage:

```text
App actions -> Team repository -> Supabase or LocalStorage
```

If these Vite env vars exist, the app uses Supabase:

```bash
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

If either env var is missing, or Supabase fails to load/save, the app falls back to LocalStorage so the deployed site still works.

The Data Status panel shows the active team storage mode:

- **Shared Supabase storage**: teams are saved to the shared active slate.
- **Local browser storage**: teams are saved only in the current browser.

### Supabase Setup

1. Create a Supabase project.
2. Open the Supabase SQL editor.
3. Run `docs/supabase-schema.sql`.
4. Copy the project URL and anon key.
5. Add them to `.env.local` for local development.
6. Add the same variables in Netlify under **Site configuration > Environment variables**.
7. Redeploy Netlify.

The Phase 4 schema uses beginner-readable tables:

- `competitions`
- `slates`
- `teams`
- `team_players`
- `slate_exposures`
- `outright_positions`

Phase 6 adds optional tournament metadata to `slates` so teams can be stored against a selected tournament slate instead of only one shared current slate. Re-run `docs/supabase-schema.sql` in Supabase SQL Editor to add the nullable metadata columns safely.

Phase 6.5 adds `slate_exposures` and `outright_positions`. Re-run `docs/supabase-schema.sql` before testing Sheet 2 import against shared Supabase storage. Without those tables, the app will fall back to LocalStorage and show a storage error.

Phase 8 adds `upload_audit_logs` and `slate_snapshots`. Re-run `docs/supabase-schema.sql` before using admin audit/snapshot restore against shared Supabase storage.

Add an admin passcode for operational safety:

```text
VITE_ADMIN_PASSCODE=choose-a-private-passcode
```

Add it to `.env.local` for local testing and to Netlify environment variables for production. This passcode only gates the app UI so normal visitors do not accidentally overwrite shared slates. It is not true security because Vite browser environment variables are shipped to the browser bundle. Proper enforcement belongs in a later Supabase Auth + Row Level Security phase.

## Dashboard Navigation

The app uses tab-style navigation rather than separate routed pages:

- **Dashboard**: trading-style hero, real slate metrics, top 10 players, top 3 fantasy teams, risk pulse, and data status.
- **Players**: searchable/sortable individual player table with fantasy exposure and click-through detail drawer.
- **Teams**: fantasy leaderboard, collapsible workbook upload, manual team tools, player picker, and team cards.
- **Exposure**: fantasy exposure table plus an import-ready outright book shell.

Light/dark mode is controlled by the toggle in the top bar and saved in LocalStorage.

## Tournament-Aware Slates

The Data Status panel includes a **Slate** selector.

- ESPN tournament slates are created/reused from the current ESPN event metadata and are preferred in the selector.
- The old `fantasy-golf-tracker-current-slate` row is treated as legacy data and hidden from the normal tournament dropdown.
- Saved Supabase tournament slates can be selected later to review or update that slate.
- LocalStorage fallback intentionally remains simple and uses one `Local Browser Slate`.
- Phase 7 adds a Teams-page Slate Manager that reads ESPN's 2026 PGA calendar, lets you search Past / Current / Upcoming tournaments, and creates/reuses a Supabase slate for the selected ESPN event.

Workbook imports, manual team edits, player picker changes, and replace/append actions all save to the currently selected slate.

Shared Supabase slates are read-only by default. Unlock admin mode on the Teams page before uploading workbooks, replacing slates, creating/editing/deleting manual teams, or adding/removing golfers. LocalStorage fallback remains editable without admin unlock.

When replacing a shared slate, the app creates a snapshot first, then asks for confirmation and names the target tournament. The Teams page shows recent audit logs and available snapshots. Admins can restore a full previous slate snapshot if a workbook replacement goes wrong.

Historical leaderboard loading is attempted by ESPN event date/id. If ESPN does not return a usable leaderboard for a selected historical event, the app still lets you manage/upload that tournament slate and shows a clear leaderboard-unavailable state.

### Scoring Status Notes

- Scheduled players score `0` until they start.
- Live placement points are included but shown as projected placement points.
- Placement points become final when the normalized tournament status is `complete`.
- Tee times/groups are shown only when the selected data source exposes those fields; the app does not fake tee-time data.

## Weekly Lineup Upload

Use the **Upload weekly lineups** panel to choose a DraftKings `.xlsx` workbook.

The importer reads the first worksheet only and expects one lineup per row:

```text
Golfer 1 | Golfer 2 | Golfer 3 | Golfer 4 | Golfer 5 | Golfer 6
```

Before saving, the app shows a preview with:

- generated lineup name
- original spreadsheet row number
- six golfers
- row warnings

Use **Import lineups** to append imported teams to the current slate, or **Replace current slate** to replace all current teams. Imported golfer names are stored as roster IDs and resolved through the existing player matching system, so ESPN Live and unmatched-player warnings keep working.

## Sheet 2 Exposure And Outright Book

The workbook importer now reads the first worksheet for lineups and the second/exposure worksheet for ownership and outright positions. The exposure sheet is usually named `Exposures`, but the parser also looks for a sheet with exposure-style headers.

Supported Sheet 2 columns are matched case-insensitively:

- `Player`
- `Exposure%`
- `Proj Own%`
- `Over/Under%`
- `Wave?`
- `Made Cut?`
- `EXC Price`
- `Stake`
- `To Win`

The Exposure page calculates **our exposure** from the current fantasy teams when Sheet 2 does not provide it:

```text
player used by matched teams / total teams
```

Field exposure comes from `Proj Own%`. O/U and leverage come from `Over/Under%`. Excel percentages like `0.65` display as `65%`.

The outright book is slate-specific. `To Win` is treated as gross return. Net result is calculated as:

```text
net if player wins = player's gross return - total stakes across all outright bets
```

That means if you have two outright bets and only one can win, the winner result includes the loss on the other stake.

The outright model is:

```ts
interface OutrightPosition {
  playerName: string;
  backStake: number;
  priceTaken: number;
  grossReturn: number;
  netResult: number;
}
```

## Netlify Functions

`netlify.toml` points Netlify at `netlify/functions`. No API key is required for the ESPN proxy.

## Netlify Environment Variables

For ESPN, no env vars are needed.

For shared Supabase team storage, set:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Vite only exposes browser env vars that start with `VITE_`, which is why the names use that prefix.
