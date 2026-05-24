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
    return <p className="rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center text-stone-600">No fantasy teams yet. Create one to start tracking the syndicate board.</p>;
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
          <article key={team.id} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{team.name}</h3>
                <p className="text-sm text-stone-500">{team.manager}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => onEditTeam(team)} className="rounded-md p-2 text-stone-600 hover:bg-stone-100" title="Edit team">
                  <Edit3 size={18} />
                </button>
                <button onClick={() => onDeleteTeam(team.id)} className="rounded-md p-2 text-rose-700 hover:bg-rose-50" title="Delete team">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <div className="mt-4 rounded-md bg-fairway-50 p-3">
              <p className="text-sm text-fairway-700">DraftKings total</p>
              <p className="text-3xl font-bold text-fairway-900">{formatPoints(total)}</p>
            </div>
            <div className="mt-4 grid gap-3">
              {team.golferIds.length === 0 ? (
                <p className="rounded-md bg-stone-100 p-3 text-sm text-stone-600">No golfers on this team yet.</p>
              ) : (
                <>
                  {matches
                    .filter((match) => match.player)
                    .map((match) => {
                      const player = match.player;
                      const score = player ? scoresByPlayerId.get(player.id) : undefined;
                      if (!player || !score) return null;
                      return (
                        <div key={score.playerId} className="rounded-md border border-stone-200 p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold">{player.name}</p>
                              <p className="text-sm text-stone-600">
                                Pos {player.position ?? '-'} - {formatScoreToPar(player.scoreToPar)} - Thru {player.thru}
                              </p>
                            </div>
                            <button onClick={() => onRemoveGolfer(team.id, match.rosterId)} className="rounded-md p-2 text-stone-500 hover:bg-stone-100" title="Remove golfer">
                              <UserMinus size={18} />
                            </button>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                            <span className={`rounded-full px-2 py-1 font-semibold ${statusClassName(player.status)}`}>{formatStatus(player.status)}</span>
                            <span className="rounded-md bg-stone-100 px-2 py-1">Holes {formatPoints(score.holePoints)}</span>
                            <span className="rounded-md bg-stone-100 px-2 py-1">Place {formatPoints(score.placementPoints)}</span>
                            <span className="rounded-md bg-stone-100 px-2 py-1">Bonus {formatPoints(score.streakBonus + score.bogeyFreeBonus + score.allRoundsUnder70Bonus + score.holeInOneBonus)}</span>
                          </div>
                        </div>
                      );
                    })}
                  {matches
                    .filter((match) => !match.player)
                    .map((match) => (
                      <div key={match.rosterId} className="rounded-md border border-rose-200 bg-rose-50 p-3 text-rose-800">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold">{displayRosterName(match.rosterId)}</p>
                            <p className="text-sm">Unmatched in {sourceName === 'espn' ? 'ESPN Live' : 'mock'} data. Counts as 0 until matched.</p>
                          </div>
                          <button onClick={() => onRemoveGolfer(team.id, match.rosterId)} className="rounded-md p-2 hover:bg-rose-100" title="Remove unmatched golfer">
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
