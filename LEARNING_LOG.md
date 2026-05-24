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

## Commands To Run

```bash
npm test
npm run build
```

If those pass locally, commit and push so Netlify can deploy Phase 2.
