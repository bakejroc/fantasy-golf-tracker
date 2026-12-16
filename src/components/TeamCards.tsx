import { useState } from 'react';
import { ConfirmModal } from './ui/ConfirmModal';
import { ChevronDown, Edit3, Trash2, UserMinus } from 'lucide-react';
import type { DataSourceName, FantasyTeam, Player, Tournament } from '../data/types';
import { scoreTeamDraftKings } from '../scoring/draftKings';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';
import { displayRosterName, getMatchedGolferIds, matchTeamRoster } from '../utils/playerMatching';

interface TeamCardsProps {
  teams: FantasyTeam[];
  players: Player[];
  sourceName: DataSourceName;
  tournamentStatus: Tournament['status'];
  canEdit?: boolean;
  expandedTeamId?: string;
  onExpandedTeamChange: (teamId?: string) => void;
  onEditTeam: (team: FantasyTeam) => void;
  onDeleteTeam: (teamId: string) => void;
  onRemoveGolfer: (teamId: string, playerId: string) => void;
}

export function TeamCards({ teams, players, sourceName, tournamentStatus, canEdit = true, expandedTeamId, onExpandedTeamChange, onEditTeam, onDeleteTeam, onRemoveGolfer }: TeamCardsProps) {
  const [deleting, setDeleting] = useState<FantasyTeam>();
  const fakeTournament = { id: '', name: '', course: '', location: '', currentRound: 1, status: tournamentStatus, startsAt: '', updatedAt: '', players };

  if (teams.length === 0) {
    return <p className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">No fantasy teams yet. Create one to start tracking the syndicate board.</p>;
  }

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      {deleting && canEdit && teams.some(team=>team.id===deleting.id) && <ConfirmModal title="Delete lineup?"
        message={'Remove ' + deleting.name + ' and its picks from this slate?'} confirmLabel="Delete lineup" isDanger
        onConfirm={()=>{ onDeleteTeam(deleting.id); setDeleting(undefined); }} onCancel={()=>setDeleting(undefined)}/>}
      {teams.map((team) => {
        const matches = matchTeamRoster(team, players, sourceName);
        const matchedGolferIds = getMatchedGolferIds(matches);
        const scores = scoreTeamDraftKings({ ...team, golferIds: matchedGolferIds }, fakeTournament);
        const scoresByPlayerId = new Map(scores.map((score) => [score.playerId, score]));
        const total = scores.reduce((sum, score) => sum + score.total, 0);
        const isExpanded = expandedTeamId === team.id;
        return (
          <article key={team.id} className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/78">
            <div className="flex items-start justify-between gap-3">
              <button type="button" onClick={() => onExpandedTeamChange(isExpanded ? undefined : team.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-emerald-50 font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200">
                  <ChevronDown size={18} className={isExpanded ? 'rotate-180 transition' : 'transition'} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-lg font-black">{team.name}</span>
                  <span className="block truncate text-sm text-slate-500 dark:text-slate-400">{team.manager} / {team.golferIds.length} golfers</span>
                </span>
              </button>
              <div hidden={!canEdit} className={canEdit ? "flex shrink-0 gap-1" : "hidden"}>
                <button disabled={!canEdit} onClick={() => onEditTeam(team)} className="rounded-full p-2 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400 dark:text-slate-300 dark:hover:bg-white/[0.06]" title={canEdit ? 'Edit team' : 'Editing unavailable'}>
                  <Edit3 size={18} />
                </button>
                <button disabled={!canEdit} onClick={() => setDeleting(team)} className="rounded-full p-2 text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:text-slate-400 dark:text-rose-300 dark:hover:bg-rose-400/10" title={canEdit ? 'Delete team' : 'Editing unavailable'}>
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-400/20 dark:bg-emerald-400/10">
              <p className="text-sm text-fairway-700 dark:text-emerald-200">DraftKings total</p>
              <p className="text-3xl font-black text-fairway-900 dark:text-emerald-100">{matchedGolferIds.length ? formatPoints(total) : '—'}</p>
            </div>
            {isExpanded && <div className="mt-4 grid gap-3">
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
                            <button disabled={!canEdit} onClick={() => onRemoveGolfer(team.id, match.rosterId)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400 dark:hover:bg-white/[0.06]" title={canEdit ? 'Remove golfer' : 'Editing unavailable'}>
                              <UserMinus size={18} />
                            </button>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                            <span className={`rounded-full px-2 py-1 font-semibold ${statusClassName(player.status)}`}>{formatStatus(player.status)}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-white/[0.06]">Holes {formatPoints(score.holePoints)}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-white/[0.06]">
                              {score.placementPointsStatus === 'projected' ? 'Projected place' : 'Place'} {formatPoints(score.placementPoints)}
                            </span>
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
                            <p className="text-sm">{!players.length ? 'Awaiting field' : <>Unmatched in {sourceName === 'espn' ? 'ESPN Live' : 'mock'} data. Counts as 0 until matched.</>}</p>
                          </div>
                          <button disabled={!canEdit} onClick={() => onRemoveGolfer(team.id, match.rosterId)} className="rounded-full p-2 hover:bg-rose-100 disabled:cursor-not-allowed disabled:text-slate-400 dark:hover:bg-rose-400/10" title={canEdit ? 'Remove unmatched golfer' : 'Editing unavailable'}>
                            <UserMinus size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                </>
              )}
            </div>}
          </article>
        );
      })}
    </section>
  );
}
