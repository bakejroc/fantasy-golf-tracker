import { Trophy } from 'lucide-react';
import type { Player, TeamSummary } from '../data/types';
import { scoreTeamDraftKings } from '../scoring/draftKings';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';
import { displayRosterName } from '../utils/playerMatching';

interface LeaderboardProps {
  summaries: TeamSummary[];
  players: Player[];
}

export function Leaderboard({ summaries, players }: LeaderboardProps) {
  const playersById = new Map(players.map((player) => [player.id, player]));

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-center gap-2">
        <Trophy size={20} className="text-pin" />
        <h2 className="text-lg font-semibold">Leaderboard</h2>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr className="text-xs uppercase text-slate-500 dark:text-slate-400">
              <th className="border-b border-slate-200 pb-2 dark:border-white/10">Rank</th>
              <th className="border-b border-slate-200 pb-2 dark:border-white/10">Team</th>
              <th className="border-b border-slate-200 pb-2 text-right dark:border-white/10">Team pts</th>
              <th className="border-b border-slate-200 pb-2 dark:border-white/10">Player points</th>
              <th className="border-b border-slate-200 pb-2 dark:border-white/10">Counts</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((summary, index) => {
              const breakdowns = scoreTeamDraftKings(
                { ...summary.team, golferIds: summary.matchedGolferIds },
                { id: '', name: '', course: '', location: '', currentRound: 1, status: 'live', startsAt: '', updatedAt: '', players },
              );
              return (
                <tr key={summary.team.id} className="align-top">
                  <td className="border-b border-slate-100 py-4 text-xl font-bold dark:border-white/10">#{index + 1}</td>
                  <td className="border-b border-slate-100 py-4 dark:border-white/10">
                    <p className="font-semibold">{summary.team.name}</p>
                    <p className="text-slate-500 dark:text-slate-400">{summary.team.manager}</p>
                  </td>
                  <td className="border-b border-slate-100 py-4 text-right text-xl font-bold dark:border-white/10">{formatPoints(summary.totalPoints)}</td>
                  <td className="border-b border-slate-100 py-4 dark:border-white/10">
                    <div className="grid gap-2">
                      {breakdowns.map((breakdown) => {
                        const player = playersById.get(breakdown.playerId);
                        if (!player) return null;
                        return (
                          <div key={breakdown.playerId} className="grid gap-2 rounded-md bg-slate-50 p-2 dark:bg-slate-800/70 md:grid-cols-[1fr_auto] md:items-center">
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
                              <span className="font-bold">{formatPoints(breakdown.total)}</span>
                            </div>
                          </div>
                        );
                      })}
                      {summary.unmatchedRosterIds.map((rosterId) => (
                        <div key={rosterId} className="grid gap-2 rounded-md bg-rose-50 p-2 text-rose-800 md:grid-cols-[1fr_auto] md:items-center">
                          <div>
                            <p className="font-medium">{displayRosterName(rosterId)}</p>
                            <p className="text-xs">Unmatched in selected data source</p>
                          </div>
                          <span className="font-bold">0</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="border-b border-slate-100 py-4 dark:border-white/10">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <span className="rounded-md bg-emerald-50 px-2 py-1">Active {summary.activeCount}</span>
                      <span className="rounded-md bg-sky-50 px-2 py-1">Made {summary.madeCutCount}</span>
                      <span className="rounded-md bg-amber-50 px-2 py-1">Missed {summary.missedCutCount}</span>
                      <span className="rounded-md bg-rose-50 px-2 py-1">WD {summary.withdrawnCount}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
