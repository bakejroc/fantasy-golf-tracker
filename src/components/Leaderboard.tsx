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
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <Trophy size={20} className="text-pin" />
        <h2 className="text-lg font-semibold">Leaderboard</h2>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr className="text-xs uppercase text-stone-500">
              <th className="border-b border-stone-200 pb-2">Rank</th>
              <th className="border-b border-stone-200 pb-2">Team</th>
              <th className="border-b border-stone-200 pb-2 text-right">Team pts</th>
              <th className="border-b border-stone-200 pb-2">Player points</th>
              <th className="border-b border-stone-200 pb-2">Counts</th>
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
                  <td className="border-b border-stone-100 py-4 text-xl font-bold">#{index + 1}</td>
                  <td className="border-b border-stone-100 py-4">
                    <p className="font-semibold">{summary.team.name}</p>
                    <p className="text-stone-500">{summary.team.manager}</p>
                  </td>
                  <td className="border-b border-stone-100 py-4 text-right text-xl font-bold">{formatPoints(summary.totalPoints)}</td>
                  <td className="border-b border-stone-100 py-4">
                    <div className="grid gap-2">
                      {breakdowns.map((breakdown) => {
                        const player = playersById.get(breakdown.playerId);
                        if (!player) return null;
                        return (
                          <div key={breakdown.playerId} className="grid gap-2 rounded-md bg-stone-50 p-2 md:grid-cols-[1fr_auto] md:items-center">
                            <div>
                              <p className="font-medium">{breakdown.playerName}</p>
                              <p className="text-xs text-stone-600">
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
                  <td className="border-b border-stone-100 py-4">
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
