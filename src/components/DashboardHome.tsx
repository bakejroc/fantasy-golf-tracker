import { AlertTriangle, BarChart3, CircleDot, Trophy, Users } from 'lucide-react';
import type { TeamSummary, Tournament } from '../data/types';
import { getPlayerLeaderboardRows, getTopTeams, getUnmatchedCount } from '../utils/dashboard';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';
import { Card } from './ui/Card';
import { StatCard } from './ui/StatCard';

interface DashboardHomeProps {
  tournament?: Tournament;
  summaries: TeamSummary[];
  lastSuccessfulLoadAt?: string;
  error?: string;
}

export function DashboardHome({ tournament, summaries, lastSuccessfulLoadAt, error }: DashboardHomeProps) {
  const topPlayers = getPlayerLeaderboardRows(tournament?.players ?? []).slice(0, 10);
  const topTeams = getTopTeams(summaries, 3);
  const unmatchedCount = getUnmatchedCount(summaries);
  const activeCount = tournament?.players.filter((player) => player.status === 'active').length ?? 0;

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tournament" value={tournament?.name ?? 'Loading'} detail={tournament?.course ?? 'Waiting for data'} icon={<Trophy size={18} />} />
        <StatCard label="Players loaded" value={tournament?.players.length ?? 0} detail={`${activeCount} active`} icon={<Users size={18} />} />
        <StatCard label="Unmatched" value={unmatchedCount} detail="Roster slots needing a match" icon={<AlertTriangle size={18} />} />
        <StatCard label="Last update" value={lastSuccessfulLoadAt ? new Date(lastSuccessfulLoadAt).toLocaleTimeString() : '-'} detail={tournament?.status ?? 'No status'} icon={<CircleDot size={18} />} />
      </div>

      {error && <Card className="border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-400/20 dark:bg-rose-950/30 dark:text-rose-200">{error}</Card>}

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <BarChart3 size={20} className="text-blue-600 dark:text-blue-300" />
            <h2 className="text-lg font-bold">Top 10 Individual Leaderboard</h2>
          </div>
          <div className="mt-4 grid gap-2">
            {topPlayers.map((row, index) => (
              <div key={row.player.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-slate-800/60">
                <span className="w-8 text-center text-lg font-black text-slate-400">#{index + 1}</span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{row.player.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pos {row.player.position ?? '-'} - {formatScoreToPar(row.player.scoreToPar)} - Thru {row.player.thru}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatPoints(row.dkPoints)}</p>
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusClassName(row.player.status)}`}>{formatStatus(row.player.status)}</span>
                </div>
              </div>
            ))}
            {topPlayers.length === 0 && <p className="rounded-md bg-slate-100 p-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">No player data loaded yet.</p>}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Trophy size={20} className="text-pin" />
            <h2 className="text-lg font-bold">Top 3 Fantasy Teams</h2>
          </div>
          <div className="mt-4 grid gap-3">
            {topTeams.map((summary, index) => (
              <div key={summary.team.id} className="rounded-md border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-800/60">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Rank #{index + 1}</p>
                    <h3 className="mt-1 text-lg font-bold">{summary.team.name}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{summary.team.manager}</p>
                  </div>
                  <p className="text-2xl font-black">{formatPoints(summary.totalPoints)}</p>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                  <span className="rounded-md bg-emerald-100 px-2 py-1 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200">A {summary.activeCount}</span>
                  <span className="rounded-md bg-sky-100 px-2 py-1 text-sky-800 dark:bg-sky-400/10 dark:text-sky-200">MC {summary.madeCutCount}</span>
                  <span className="rounded-md bg-amber-100 px-2 py-1 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">CUT {summary.missedCutCount}</span>
                  <span className="rounded-md bg-rose-100 px-2 py-1 text-rose-800 dark:bg-rose-400/10 dark:text-rose-200">WD {summary.withdrawnCount}</span>
                </div>
              </div>
            ))}
            {topTeams.length === 0 && <p className="rounded-md bg-slate-100 p-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">No fantasy teams yet.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
