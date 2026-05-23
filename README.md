# Fantasy Golf Tracker

Phase 1 of a Vite, React, TypeScript, Tailwind, Vitest, LocalStorage, and Netlify fantasy golf tracker.

## What It Does

- Create, edit, and delete fantasy teams.
- Add or remove golfers from each team.
- Persist teams in browser LocalStorage.
- Score golfers with isolated DraftKings fantasy golf logic.
- Show a polished leaderboard with team points, player points, position, score, thru, status, and active/cut/withdrawn counts.
- Use normalized tournament data so mock, PGA Tour, or ESPN sources can share one UI contract.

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

Phase 1 uses realistic local mock data. `src/data/sources/pgaTourSource.ts` and `src/data/sources/espnSource.ts` are adapter stubs that document where live source work should plug in later.
