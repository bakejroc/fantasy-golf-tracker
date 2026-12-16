import { Trophy } from 'lucide-react';
import { Fragment } from 'react';
import type { Player, TeamSummary, Tournament } from '../data/types';
import { scoreTeamDraftKings } from '../scoring/draftKings';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';
import { displayRosterName } from '../utils/playerMatching';
import { Card } from './ui/Card';

interface LeaderboardProps {
  summaries: TeamSummary[];
  players: Player[];
  tournamentStatus: Tournament['status'];
  expandedTeamId?: string;
  onExpandedTeamChange?: (teamId?: string) => void;
}

export function Leaderboard({ summaries, players, tournamentStatus, expandedTeamId, onExpandedTeamChange }: LeaderboardProps) {
  const ranks = new Map<number, number>();
  const playersById = new Map(players.map((player) => [player.id, player]));

  return (
    <Card>
      <div className="flex items-center gap-2 border-b border-slate-200/70 p-5 dark:border-white/10">
        <Trophy size={20} className="text-amber-500" />
        <h2 className="text-lg font-black">Leaderboard</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="team-table w-full min-w-[920px] border-separate border-spacing-0 text-left text-sm">
          <thead className="bg-slate-50/90 text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
            <tr>
              <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Rank</th>
              <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Team</th>
              <th className="border-b border-slate-200/70 px-4 py-3 text-right dark:border-white/10">Team pts</th>
              <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Counts</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((summary, index) => {
              if (!ranks.has(summary.totalPoints)) ranks.set(summary.totalPoints, index + 1);
              const isExpanded = expandedTeamId === summary.team.id;
              const breakdowns = !isExpanded ? [] : scoreTeamDraftKings(
                { ...summary.team, golferIds: summary.matchedGolferIds },
                { id: '', name: '', course: '', location: '', currentRound: 1, status: tournamentStatus, startsAt: '', updatedAt: '', players },
              );
              return (
                <Fragment key={summary.team.id}>
                  <tr
                    className="cursor-pointer align-middle hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5"
                    onClick={() => onExpandedTeamChange?.(isExpanded ? undefined : summary.team.id)}
                  >
                    <td className="border-b border-slate-100 px-4 py-4 text-xl font-black text-slate-400 dark:border-white/10">{summary.matchedGolferIds.length ? '#' + ranks.get(summary.totalPoints) : '—'}</td>
                    <td className="border-b border-slate-100 px-4 py-4 dark:border-white/10">
                      <button className="text-left font-black" aria-expanded={isExpanded}>{summary.team.name}</button>
                      <p className="text-slate-500 dark:text-slate-400">{summary.team.manager}</p>
                    </td>
                    <td className="border-b border-slate-100 px-4 py-4 text-right text-xl font-black dark:border-white/10">{summary.matchedGolferIds.length ? formatPoints(summary.totalPoints) : '—'}</td>
                    <td className="border-b border-slate-100 px-4 py-4 dark:border-white/10">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200">Active {summary.activeCount}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700 dark:bg-white/10 dark:text-slate-200">Sched {summary.scheduledCount}</span>
                        <span className="rounded-full bg-sky-50 px-2 py-1 text-sky-800 dark:bg-sky-400/10 dark:text-sky-200">Made {summary.madeCutCount}</span>
                        <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">Missed {summary.missedCutCount}</span>
                        <span className="rounded-full bg-rose-50 px-2 py-1 text-rose-800 dark:bg-rose-400/10 dark:text-rose-200">WD {summary.withdrawnCount}</span>
                      </div>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr>
                      <td colSpan={4} className="border-b border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.025]">
                        <div className="grid gap-2">
                          {breakdowns.map((breakdown) => {
                            const player = playersById.get(breakdown.playerId);
                            if (!player) return null;
                            return (
                              <div key={breakdown.playerId} className="grid gap-2 rounded-2xl border border-slate-200 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.04] md:grid-cols-[1fr_auto] md:items-center">
                                <div>
                                  <p className="font-medium">{breakdown.playerName}</p>
                                  <p className="text-xs text-slate-600 dark:text-slate-400">
                                    Pos {player.position ?? '-'} - {formatScoreToPar(player.scoreToPar)} - Thru {player.thru}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 md:justify-end">
                                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusClassName(player.status)}`}>
                                    {formatStatus(player.status)}
                                  </span>
                                  <span className="font-black">{formatPoints(breakdown.total)}</span>
                                </div>
                              </div>
                            );
                          })}
                          {summary.unmatchedRosterIds.map((rosterId) => (
                            <div key={rosterId} className="grid gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-rose-800 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-100 md:grid-cols-[1fr_auto] md:items-center">
                              <div>
                                <p className="font-medium">{displayRosterName(rosterId)}</p>
                                <p className="text-xs">Unmatched in selected data source</p>
                              </div>
                              <span className="font-bold">0</span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
