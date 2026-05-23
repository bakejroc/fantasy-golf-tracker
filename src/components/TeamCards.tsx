import { Edit3, Trash2, UserMinus } from 'lucide-react';
import type { FantasyTeam, Player } from '../data/types';
import { scoreTeamDraftKings } from '../scoring/draftKings';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';

interface TeamCardsProps {
  teams: FantasyTeam[];
  players: Player[];
  onEditTeam: (team: FantasyTeam) => void;
  onDeleteTeam: (teamId: string) => void;
  onRemoveGolfer: (teamId: string, playerId: string) => void;
}

export function TeamCards({ teams, players, onEditTeam, onDeleteTeam, onRemoveGolfer }: TeamCardsProps) {
  const playersById = new Map(players.map((player) => [player.id, player]));
  const fakeTournament = { id: '', name: '', course: '', location: '', currentRound: 1, status: 'live' as const, startsAt: '', updatedAt: '', players };

  if (teams.length === 0) {
    return <p className="rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center text-stone-600">No fantasy teams yet. Create one to start tracking the syndicate board.</p>;
  }

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      {teams.map((team) => {
        const scores = scoreTeamDraftKings(team, fakeTournament);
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
              {scores.length === 0 ? (
                <p className="rounded-md bg-stone-100 p-3 text-sm text-stone-600">No golfers on this team yet.</p>
              ) : (
                scores.map((score) => {
                  const player = playersById.get(score.playerId);
                  if (!player) return null;
                  return (
                    <div key={score.playerId} className="rounded-md border border-stone-200 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{player.name}</p>
                          <p className="text-sm text-stone-600">
                            Pos {player.position ?? '-'} · {formatScoreToPar(player.scoreToPar)} · Thru {player.thru}
                          </p>
                        </div>
                        <button onClick={() => onRemoveGolfer(team.id, player.id)} className="rounded-md p-2 text-stone-500 hover:bg-stone-100" title="Remove golfer">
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
                })
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
