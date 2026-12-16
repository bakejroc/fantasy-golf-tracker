# Fantasy Golf Tracker

Fantasy golf tracker built with Vite, React, TypeScript, Tailwind, Vitest, Supabase-ready shared storage, LocalStorage fallback, ESPN data, and Netlify.

## Following a tournament

Choose the tournament at the top of any tab. During breaks the app remembers a saved selection, including a future opener. A current event takes priority at startup. ESPN refreshes every minute during play and every five minutes for scheduled events while the tab is visible. A failed refresh keeps the last successful scores for that event and shows a warning. A new event never inherits the previous leaderboard.

Star a lineup on the dashboard to pin it on this device. Choose **My picks** to limit the leaderboard to matched golfers in the loaded teams. Open a golfer for the hole card and points breakdown. Rankings are estimates based on ESPN data, with shared placement for tied scores and a separate winner after a playoff. The under-70 bonus assumes four rounds. Missing hole data can leave estimates incomplete.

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

Without both values the app runs in local demo mode. With both values it requires a signed-in tracker account. Shared read or write failures disable editing and never copy shared teams to browser storage. Reload and verify the selected tournament before retrying a failed save.

### Private shared setup

Use a fresh, isolated Supabase project for staging. Keep the legacy project paused. Do not copy previous lineups or use a service key in the browser.

1. Before connecting any clients, run these scripts in order in the staging SQL editor.
   - `docs/supabase-schema.sql` creates the tables and enables row level security.
   - `docs/supabase-atomic-team-replacement.sql` installs the roster and workbook functions. Reapply this file in staging if only the original roster function is installed.
   - `docs/supabase-private-shared.sql` installs the editor and viewer policies. Review unexpected existing policies separately.
   - On a disposable database, run the base SQL tests below before adding the Google policy.
   - Run `docs/supabase-google-invitations.sql` once on a project with no Auth users. It restricts sign-ups across the project. Run `scripts/test-google-invitations.sql` to check permissions with rolled-back fixtures.
2. Follow [Google sign-in for private staging](docs/google-sign-in.md) to configure OAuth and grant access. Viewers can read slates and lineups. Only editors can write or read the private exposure, outright, snapshot and audit tables.
3. Set both browser variables above in `.env.staging.local` for the staging project and run `npm run dev -- --mode staging --port 3000 --strictPort`. Verify with synthetic data and separate editor and viewer sessions.
4. Save a lineup-only workbook, verify readback from the viewer, then repeat with a synthetic Sheet 2. Verify a neighbouring slate stays unchanged. Test a snapshot restore and verify the viewer cannot read private records.

For a disposable database with Supabase auth functions and roles, run `scripts/test-atomic-team-replacement.sql` and `scripts/test-private-shared-launch.sql` as the database owner before installing the Google policy. Both scripts roll back their fixtures. Run `npm test` and `npm run build` for client checks.

### Save behaviour

Lineup-only imports preserve the existing Sheet 2. Sheet 2 replacement is opt-in. When selected, both collections are replaced with the workbook contents in the same transaction as the teams. Check the preview before saving, especially when one collection is empty. Duplicate golfers within one lineup are rejected. Repeated combinations across lineups are flagged and retained. A snapshot restore replaces all three together, including empty collections. Snapshot creation precedes a confirmed replacement. The audit entry is a separate request after a successful write. If logging fails, verify the saved data before attempting another import.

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
- The Teams page loads the current ESPN calendar and includes next season in December. Editors can prepare a tournament slate in advance.

Workbook imports, manual team edits, player picker changes, and replace/append actions all save to the currently selected slate.

Shared edits require an editor account. Local demo mode remains editable.

After confirmation, the app takes a snapshot before replacing a shared slate. Editors can review the audit history and restore snapshots on the Teams page.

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
