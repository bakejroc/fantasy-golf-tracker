import { AlertTriangle, ArrowRight, BarChart3, CircleDot, Database, ShieldCheck, Trophy, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DataSourceName, TeamSummary, Tournament } from '../../data/types';
import type { StorageStatus } from '../../storage/types';
import { getPlayerLeaderboardRows, getTopTeams } from '../../utils/dashboard';
import { getExposurePulse } from '../../utils/exposure';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../../utils/formatting';
import type { AppTab } from '../layout/AppShell';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';

interface DashboardPageProps {
  tournament?: Tournament;
  summaries: TeamSummary[];
  sourceName: DataSourceName;
  storageStatus: StorageStatus;
  lastSuccessfulLoadAt?: string;
  error?: string;
  dataStatusPanel: ReactNode;
  isTeamsLoading: boolean;
  onResetTeams: () => void;
  onTabChange: (tab: AppTab) => void;
  onTeamSelect: (teamId: string) => void;
}

const formatPercent = (value: number): string => `${value}%`;

export function DashboardPage({
  tournament,
  summaries,
  sourceName,
  storageStatus,
  lastSuccessfulLoadAt,
  error,
  dataStatusPanel,
  isTeamsLoading,
  onResetTeams,
  onTabChange,
  onTeamSelect,
}: DashboardPageProps) {
  const players = tournament?.players ?? [];
  const pulse = getExposurePulse(players, summaries);
  const topPlayers = getPlayerLeaderboardRows(players, 'position', tournament?.status ?? 'live').slice(0, 10);
  const topTeams = getTopTeams(summaries, 3);
  const activeCount = players.filter((player) => player.status === 'active').length;
  const scheduledCount = players.filter((player) => player.status === 'scheduled').length;

  return (
    <div className="grid gap-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
        <Card className="p-6 sm:p-7">
          <div className="flex flex-wrap gap-2">
            <Chip tone={sourceName === 'espn' ? 'good' : 'info'}>
              <CircleDot size={12} className="mr-1" />
              {sourceName === 'espn' ? 'ESPN Live connected' : 'Mock mode'}
            </Chip>
            <Chip tone={storageStatus.isShared ? 'good' : 'warn'}>
              <ShieldCheck size={12} className="mr-1" />
              {storageStatus.isShared ? 'Shared slate' : 'Local slate'}
            </Chip>
          </div>
          <h1 className="mt-5 max-w-4xl text-4xl font-black leading-[0.95] tracking-tight text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">
            One screen for fantasy golf and trading exposure.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
            Track uploaded teams, live player scoring, cut status, ownership leverage, and outright result exposure without
            everyone needing the same workbook on their own machine.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <b className="block text-2xl font-black">{pulse.selectionsTracked}</b>
              <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Selections tracked</span>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <b className="block text-2xl font-black">{summaries.length}</b>
              <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Fantasy teams</span>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <b className="block text-2xl font-black">{formatPercent(pulse.matchedPercent)}</b>
              <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Players matched</span>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <b className="block text-2xl font-black">{sourceName === 'espn' ? 'Live' : 'Mock'}</b>
              <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Scoring source</span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="border-b border-slate-200/70 p-5 dark:border-white/10">
            <h2 className="text-lg font-black">Top 3 fantasy teams</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Fast glance for the syndicate leaderboard.</p>
          </div>
          <div className="grid gap-3 p-5">
            {topTeams.map((summary, index) => (
              <button
                key={summary.team.id}
                type="button"
                onClick={() => onTeamSelect(summary.team.id)}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/70 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-emerald-400/30 dark:hover:bg-emerald-400/5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-black">{summary.team.name}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {summary.team.manager} / {summary.scheduledCount} scheduled / {summary.madeCutCount} made / {summary.missedCutCount} missed
                    </p>
                  </div>
                </div>
                <b className="text-lg font-black">{formatPoints(summary.totalPoints)}</b>
              </button>
            ))}
            {topTeams.length === 0 && <EmptyState title="No fantasy teams yet" message="Create or import teams to populate the syndicate standings." />}
          </div>
        </Card>
      </div>

      {error && <Card className="border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-400/20 dark:bg-rose-950/30 dark:text-rose-200">{error}</Card>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-5">
          <div className="grid auto-rows-min items-start gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="h-fit self-start rounded-xl p-2.5">
              <div className="flex items-center gap-1.5">
                <Database size={13} className="text-emerald-500" />
                <p className="text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Tournament</p>
              </div>
              <p className="mt-1 truncate text-sm font-black">{tournament?.name ?? 'Loading'}</p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{tournament?.course ?? 'Waiting for data'}</p>
            </Card>
            <Card className="h-fit self-start rounded-xl p-2.5">
              <div className="flex items-center gap-1.5">
                <Users size={13} className="text-sky-500" />
                <p className="text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Players loaded</p>
              </div>
              <p className="mt-1 text-sm font-black">{players.length}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {activeCount} active / {scheduledCount} scheduled
              </p>
            </Card>
            <Card className="h-fit self-start rounded-xl p-2.5">
              <div className="flex items-center gap-1.5">
                <AlertTriangle size={13} className="text-amber-500" />
                <p className="text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Unmatched</p>
              </div>
              <p className="mt-1 text-sm font-black">{pulse.unmatchedSelections}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Need match</p>
            </Card>
            <Card className="h-fit self-start rounded-xl p-2.5">
              <div className="flex items-center gap-1.5">
                <CircleDot size={13} className="text-emerald-500" />
                <p className="text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Last update</p>
              </div>
              <p className="mt-1 text-sm font-black">{lastSuccessfulLoadAt ? new Date(lastSuccessfulLoadAt).toLocaleTimeString() : '-'}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{tournament?.status ?? 'No status'}</p>
            </Card>
          </div>

          <Card>
            <div className="flex flex-col gap-3 border-b border-slate-200/70 p-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 size={20} className="text-sky-500" />
                  <h2 className="text-lg font-black">Individual leaderboard snapshot</h2>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Top 10 players, live hole status and DK points.</p>
              </div>
              <button type="button" onClick={() => onTabChange('players')} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-sm font-black hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]">
                Open players <ArrowRight size={16} />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm">
                <thead className="bg-slate-50/90 text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                  <tr>
                    <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Rank</th>
                    <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Player</th>
                    <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Total</th>
                    <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Thru</th>
                    <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">DK Pts</th>
                    <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {topPlayers.map((row, index) => (
                    <tr key={row.player.id} className="hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5">
                      <td className="border-b border-slate-100 px-4 py-3 font-black text-slate-400 dark:border-white/10">#{row.player.position ?? index + 1}</td>
                      <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{row.player.name}</td>
                      <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatScoreToPar(row.player.scoreToPar)}</td>
                      <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">{row.player.thru}</td>
                      <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatPoints(row.dkPoints)}</td>
                      <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-black ${statusClassName(row.player.status)}`}>{formatStatus(row.player.status)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {topPlayers.length === 0 && <div className="p-5"><EmptyState title="No player data loaded" message="Refresh the selected tournament source to populate the live board." /></div>}
            </div>
          </Card>
        </div>

        <div className="grid content-start gap-5">
          <Card>
            <div className="border-b border-slate-200/70 p-5 dark:border-white/10">
              <h2 className="text-lg font-black">Risk pulse</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Trading-style summary from real fantasy state.</p>
            </div>
            <div className="grid gap-3 p-5">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="text-sm text-slate-500 dark:text-slate-400">Biggest fantasy exposure</span>
                <b className="text-right">{pulse.highestExposure ? `${pulse.highestExposure.player.name} ${pulse.highestExposure.ourExposure}%` : 'None'}</b>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="text-sm text-slate-500 dark:text-slate-400">Unmatched roster slots</span>
                <b>{pulse.unmatchedSelections}</b>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="text-sm text-slate-500 dark:text-slate-400">Cut pressure</span>
                <b>{pulse.cutPressureCount} players</b>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="text-sm text-slate-500 dark:text-slate-400">Outright book</span>
                <b>Not connected yet</b>
              </div>
            </div>
          </Card>
          {dataStatusPanel}
          <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={onResetTeams}
              disabled={isTeamsLoading || storageStatus.isShared}
              className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm font-black shadow-sm hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
            >
              {isTeamsLoading ? 'Loading teams...' : storageStatus.isShared ? 'Demo reset disabled' : 'Reset demo teams'}
            </button>
            <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {storageStatus.isShared
                ? 'Shared slates protect uploaded lineups. Use workbook replace on the Teams page when you deliberately want to overwrite a slate.'
                : 'Local demo reset only affects this browser.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
