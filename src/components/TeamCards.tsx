import { Edit3, Trash2, UserMinus } from 'lucide-react';
import type { DataSourceName, FantasyTeam, Player } from '../data/types';
import { scoreTeamDraftKings } from '../scoring/draftKings';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';
import { displayRosterName, getMatchedGolferIds, matchTeamRoster } from '../utils/playerMatching';

interface TeamCardsProps {
  teams: FantasyTeam[];
  players: Player[];
  sourceName: DataSourceName;
  onEditTeam: (team: FantasyTeam) => void;
  onDeleteTeam: (teamId: string) => void;
  onRemoveGolfer: (teamId: string, playerId: string) => void;
}

export function TeamCards({ teams, players, sourceName, onEditTeam, onDeleteTeam, onRemoveGolfer }: TeamCardsProps) {
  const fakeTournament = { id: '', name: '', course: '', location: '', currentRound: 1, status: 'live' as const, startsAt: '', updatedAt: '', players };

  if (teams.length === 0) {
    return <p className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">No fantasy teams yet. Create one to start tracking the syndicate board.</p>;
  }

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      {teams.map((team) => {
        const matches = matchTeamRoster(team, players, sourceName);
        const matchedGolferIds = getMatchedGolferIds(matches);
        const scores = scoreTeamDraftKings({ ...team, golferIds: matchedGolferIds }, fakeTournament);
        const scoresByPlayerId = new Map(scores.map((score) => [score.playerId, score]));
        const total = scores.reduce((sum, score) => sum + score.total, 0);
        return (
          <article key={team.id} className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/78">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black">{team.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{team.manager}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => onEditTeam(team)} className="rounded-full p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]" title="Edit team">
                  <Edit3 size={18} />
                </button>
                <button onClick={() => onDeleteTeam(team.id)} className="rounded-full p-2 text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-400/10" title="Delete team">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-400/20 dark:bg-emerald-400/10">
              <p className="text-sm text-fairway-700 dark:text-emerald-200">DraftKings total</p>
              <p className="text-3xl font-black text-fairway-900 dark:text-emerald-100">{formatPoints(total)}</p>
            </div>
            <div className="mt-4 grid gap-3">
              {team.golferIds.length === 0 ? (
                <p className="rounded-2xl bg-slate-100 p-3 text-sm text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">No golfers on this team yet.</p>
              ) : (
                <>
                  {matches
                    .filter((match) => match.player)
                    .map((match) => {
                      const player = match.player;
                      const score = player ? scoresByPlayerId.get(player.id) : undefined;
                      if (!player || !score) return null;
                      return (
                        <div key={score.playerId} className="rounded-2xl border border-slate-200 bg-white/60 p-3 dark:border-white/10 dark:bg-white/[0.04]">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold">{player.name}</p>
                              <p className="text-sm text-slate-600 dark:text-slate-400">
                                Pos {player.position ?? '-'} - {formatScoreToPar(player.scoreToPar)} - Thru {player.thru}
                              </p>
                            </div>
                            <button onClick={() => onRemoveGolfer(team.id, match.rosterId)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]" title="Remove golfer">
                              <UserMinus size={18} />
                            </button>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                            <span className={`rounded-full px-2 py-1 font-semibold ${statusClassName(player.status)}`}>{formatStatus(player.status)}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-white/[0.06]">Holes {formatPoints(score.holePoints)}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-white/[0.06]">Place {formatPoints(score.placementPoints)}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-white/[0.06]">Bonus {formatPoints(score.streakBonus + score.bogeyFreeBonus + score.allRoundsUnder70Bonus + score.holeInOneBonus)}</span>
                          </div>
                        </div>
                      );
                    })}
                  {matches
                    .filter((match) => !match.player)
                    .map((match) => (
                      <div key={match.rosterId} className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-rose-800 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-100">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold">{displayRosterName(match.rosterId)}</p>
                            <p className="text-sm">Unmatched in {sourceName === 'espn' ? 'ESPN Live' : 'mock'} data. Counts as 0 until matched.</p>
                          </div>
                          <button onClick={() => onRemoveGolfer(team.id, match.rosterId)} className="rounded-full p-2 hover:bg-rose-100 dark:hover:bg-rose-400/10" title="Remove unmatched golfer">
                            <UserMinus size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                </>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
