import { Course } from '../ui/Course';
import { useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, Flag, RefreshCw, Star, Users } from 'lucide-react';
import type { DataSourceName, TeamSummary, Tournament } from '../../data/types';
import type { StorageStatus } from '../../storage/types';
import { getPlayerLeaderboardRows } from '../../utils/dashboard';
import { getExposurePulse } from '../../utils/exposure';
import { formatPoints, formatScoreToPar } from '../../utils/formatting';

import type { AppTab } from '../layout/AppShell';
import { Card } from '../ui/Card';
import { ConfirmModal } from '../ui/ConfirmModal';

interface DashboardPageProps {
  tournament?: Tournament;
  summaries: TeamSummary[];
  sourceName: DataSourceName;
  storageStatus: StorageStatus;
  lastSuccessfulLoadAt?: string;
  error?: string;
  dataStatusPanel: ReactNode;
  isTeamsLoading: boolean;
  isLoading: boolean;
  onResetTeams: () => void;
  onTabChange: (tab: AppTab) => void;
  onTeamSelect: (teamId: string) => void;
  onPlayerSelect: (playerId: string) => void;
  onRefresh: () => void;
  readOnly: boolean;
}

function readPins(key: string): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function DashboardPage({
  tournament,
  summaries,
  sourceName,
  storageStatus,
  lastSuccessfulLoadAt,
  error,
  dataStatusPanel,
  isTeamsLoading,
  isLoading,
  onResetTeams,
  onTabChange,
  onTeamSelect,
  onPlayerSelect,
  onRefresh,
  readOnly,
}: DashboardPageProps) {
  const players = tournament?.players ?? [];
  const pulse = getExposurePulse(players, summaries);
  const [reset, setReset] = useState(false);
  const [owned, setOwned] = useState(false);
  const [search, setSearch] = useState('');
  const key = 'fgt:pins:' + (storageStatus.isShared ? 'shared' : 'local') + ':' + tournament?.id;
  const [pins, setPins] = useState(() => readPins(key));
  const toggle = (id: string) => {
    const updated = pins.includes(id) ? pins.filter((p) => p !== id) : [...pins, id];
    setPins(updated);
    try {
      localStorage.setItem(key, JSON.stringify(updated));
    } catch {
      /* Session-only pins. */
    }
  };
  const tracked = new Set(summaries.flatMap((s) => s.matchedGolferIds));
  const leaders = getPlayerLeaderboardRows(players, 'position', tournament?.status)
    .filter((row) => !owned || tracked.has(row.player.id))
    .slice(0, 8);
  const live = tournament?.status === 'live';
  const hasScores = players.length > 0 && tournament?.status !== 'scheduled';
  const title = tournament?.name ?? (isLoading ? 'Loading tournament…' : 'Scores unavailable');
  const rank = new Map<number, number>();
  const teams = summaries
    .map((s, i) => {
      if (!rank.has(s.totalPoints)) rank.set(s.totalPoints, i + 1);
      return { ...s, rank: rank.get(s.totalPoints), pinned: pins.includes(s.team.id) };
    })
    .filter(({ team }) =>
      [team.name, team.manager, ...team.golferIds].join(' ').toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const date = tournament && new Date(tournament.startsAt);
  const labels = [
    ['Lineups', isTeamsLoading ? '…' : summaries.length],
    ['Golfers picked', pulse.selectionsTracked],
    ['Matched', players.length && pulse.selectionsTracked ? pulse.matchedPercent + '%' : '—'],
    ['Best DK score', hasScores && summaries[0]?.matchedGolferIds.length ? formatPoints(summaries[0].totalPoints) : '—'],
  ];
  return (
    <div className="grid min-w-0 gap-4">
      <section className="course-banner">
        <Course />
        <div className="relative z-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-widest">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5">
              <span className="h-2 w-2 rounded-full bg-[#d6eb83]" />
              {error
                ? 'Check feed'
                : !tournament
                  ? 'Connecting'
                  : live
                    ? 'Round ' + tournament.currentRound
                    : tournament.status === 'complete'
                      ? 'Final'
                      : 'Upcoming'}
            </span>
            {sourceName === 'espn' ? 'PGA Tour' : 'Practice'} ·{' '}
            {date && Number.isFinite(+date)
              ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
              : 'Golf'}
          </div>
          <h1 className="mt-4 max-w-[19ch] font-serif text-[clamp(2rem,4vw,3.8rem)] leading-[1.03] tracking-tight">{title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-full bg-[#dcf18c] px-4 py-2.5 text-sm font-bold text-[#10312b]"
            >
              <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <span className="text-xs font-medium text-white/90">
              {lastSuccessfulLoadAt ? 'Updated ' + new Date(lastSuccessfulLoadAt).toLocaleTimeString() : 'Awaiting scores'}
              {live && sourceName === 'espn' ? ' · Every 60s' : ''}
            </span>
          </div>
        </div>
      </section>
      {(error || storageStatus.error) && (
        <div role="alert" className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
          {storageStatus.error ||
            (players.length
              ? 'Refresh failed. Showing the last available scores.'
              : 'ESPN is unavailable. Try refreshing or choose another tournament.')}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {labels.map(([label, value]) => (
          <Card key={label} className="px-4 py-3 sm:px-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-300">{label}</div>
            <div className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{value}</div>
          </Card>
        ))}
      </div>
      {pulse.unmatchedSelections > 0 && players.length > 0 && (
        <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
          Partial scores · {pulse.unmatchedSelections} unmatched picks. Check names in the data panel below.
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <div className="board-heading">
            <h2>
              <Users size={19} />
              Lineups
            </h2>
            <button onClick={() => onTabChange('teams')}>
              {readOnly ? 'View teams' : 'Manage'}
              <ArrowRight size={16} />
            </button>
          </div>
          {summaries.length > 0 && (
            <div className="px-4 pb-3">
              <input
                type="search"
                aria-label="Find a lineup"
                placeholder="Search teams, managers or golfers"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-white/20"
              />
            </div>
          )}
          <div className="max-h-[460px] overflow-y-auto">
            {teams.map(({ team, totalPoints, matchedGolferIds, unmatchedRosterIds, rank, pinned }) => (
              <div key={team.id} className="board-row">
                <button
                  type="button"
                  className="grid h-11 w-10 shrink-0 place-items-center"
                  aria-label={(pinned ? 'Unpin ' : 'Pin ') + team.name}
                  aria-pressed={pinned}
                  onClick={() => toggle(team.id)}
                >
                  <Star
                    size={17}
                    fill={pinned ? 'currentColor' : 'none'}
                    className={pinned ? 'text-amber-500' : 'text-slate-400'}
                  />
                </button>
                <button
                  className="flex min-w-0 flex-1 items-center gap-3 py-3 pr-4 text-left"
                  onClick={() => onTeamSelect(team.id)}
                >
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate">{team.name}</strong>
                    <span className="block truncate text-xs text-slate-500 dark:text-slate-300">
                      {team.manager} ·{' '}
                      {players.length
                        ? matchedGolferIds.length + '/' + team.golferIds.length + ' matched'
                        : team.golferIds.length + ' picks'}
                    </span>
                  </div>
                  <span className="text-right font-bold">
                    {hasScores && matchedGolferIds.length ? formatPoints(totalPoints) : '—'}
                    <span className="block text-xs font-normal text-slate-500 dark:text-slate-300">
                      {hasScores && matchedGolferIds.length ? (unmatchedRosterIds.length ? 'Partial' : '#' + rank) : 'Pending'}
                    </span>
                  </span>
                </button>
              </div>
            ))}
          </div>
          {!teams.length && (
            <div className="p-6 text-center text-sm">
              {isTeamsLoading ? (
                'Loading lineups…'
              ) : search ? (
                'No matching lineups'
              ) : readOnly ? (
                'Waiting for the first lineup.'
              ) : (
                <button className="font-bold underline" onClick={() => onTabChange('teams')}>
                  Add the first lineup
                </button>
              )}
            </div>
          )}
          <p className="border-t border-slate-200/70 px-4 py-3 text-xs text-slate-500 dark:border-white/10 dark:text-slate-300">
            Star a lineup to keep it at the top on this device.
          </p>
        </Card>
        <Card>
          <div className="board-heading">
            <h2>
              <Flag size={18} />
              Leaderboard
            </h2>
            <button onClick={() => onTabChange('players')}>
              All players <ArrowRight size={16} />
            </button>
          </div>
          <div className="flex gap-2 px-4 pb-3">
            {['Field', 'My picks'].map((l, i) => (
              <button key={l} aria-pressed={owned === !!i} onClick={() => setOwned(!!i)} className="segment">
                {l}
              </button>
            ))}
          </div>
          <div className="score-grid bg-slate-100 text-xs font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-300">
            <span>Pos</span>
            <span>Player</span>
            <span>Par</span>
            <span>Thru</span>
            <span>DK</span>
          </div>
          {leaders.map(({ player, dkPoints }) => (
            <button key={player.id} className="score-grid board-row text-left" onClick={() => onPlayerSelect(player.id)}>
              <span className="text-slate-500 dark:text-slate-300">{player.position ?? '—'}</span>
              <span className="truncate font-semibold">
                {player.name}
                {tracked.has(player.id) && (
                  <span title="In your lineups" className="ml-1 text-emerald-500">
                    ●
                  </span>
                )}
              </span>
              <span>{formatScoreToPar(player.scoreToPar)}</span>
              <span>{player.status === 'missed-cut' ? 'CUT' : player.status === 'withdrawn' ? 'WD' : player.thru || '—'}</span>
              <b className="text-emerald-800 dark:text-emerald-300">{hasScores ? formatPoints(dkPoints) : '—'}</b>
            </button>
          ))}
          {!leaders.length && (
            <p className="p-6 text-center text-sm">
              {players.length
                ? 'No picks matched this field.'
                : isLoading
                  ? 'Loading field…'
                  : 'The field has not been published yet.'}
            </p>
          )}
        </Card>
      </div>
      <details className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
        <summary className="flex cursor-pointer items-center justify-between font-semibold">
          Score source, matching and storage <ChevronDown size={18} />
        </summary>
        <div className="mt-4">{dataStatusPanel}</div>
        {!storageStatus.isShared && (
          <button className="mt-4 text-sm underline" onClick={() => setReset(true)}>
            Reset demo teams
          </button>
        )}
      </details>
      {reset && (
        <ConfirmModal
          title="Reset demo teams?"
          message="Your local lineups will be replaced with demo teams."
          confirmLabel="Reset teams"
          isDanger
          onCancel={() => setReset(false)}
          onConfirm={() => {
            setReset(false);
            onResetTeams();
          }}
        />
      )}
    </div>
  );
}
