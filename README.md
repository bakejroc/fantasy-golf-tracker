# Fantasy Golf Tracker

Phase 2 of a Vite, React, TypeScript, Tailwind, Vitest, LocalStorage, ESPN data, and Netlify fantasy golf tracker.

## What It Does

- Create, edit, and delete fantasy teams.
- Add or remove golfers from each team.
- Persist teams in browser LocalStorage.
- Score golfers with isolated DraftKings fantasy golf logic.
- Show a polished leaderboard with team points, player points, position, score, thru, status, and active/cut/withdrawn counts.
- Use normalized tournament data so mock, PGA Tour, or ESPN sources can share one UI contract.
- Switch between Mock mode and ESPN Live mode.
- Match stored fantasy roster IDs to live leaderboard players by ID, ESPN source ID, normalized name, or alias fallback.
- Show unmatched fantasy players instead of silently dropping them from team totals.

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

ESPN Live mode fetches `https://site.api.espn.com/apis/site/v2/sports/golf/pga/scoreboard`. If browser CORS blocks the direct fetch, the app retries through the Netlify Function at `/.netlify/functions/espnLeaderboard`.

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

## Netlify Functions

`netlify.toml` points Netlify at `netlify/functions`. No API key is required for the ESPN proxy.
