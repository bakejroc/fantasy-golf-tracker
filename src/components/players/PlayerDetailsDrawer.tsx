import { X } from 'lucide-react';
import type { Player } from '../../data/types';
import { scorePlayerDraftKings } from '../../scoring/draftKings';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../../utils/formatting';
import { Chip } from '../ui/Chip';

interface PlayerDetailsDrawerProps {
  player: Player;
  onClose: () => void;
}

export function PlayerDetailsDrawer({ player, onClose }: PlayerDetailsDrawerProps) {
  const score = scorePlayerDraftKings(player);
  const hasHoleData = player.rounds.some((round) => round.holes.length > 0);

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/60 p-3 backdrop-blur-sm" role="dialog" aria-modal="true">
      <aside className="ml-auto flex h-full w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-950">
        <div className="border-b border-slate-200/80 p-5 dark:border-white/10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">{player.country}</p>
              <h2 className="mt-1 text-2xl font-black tracking-tight">{player.name}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                <Chip tone="info">Pos {player.position ?? '-'}</Chip>
                <Chip>{formatScoreToPar(player.scoreToPar)}</Chip>
                <Chip>Thru {player.thru}</Chip>
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-black ${statusClassName(player.status)}`}>
                  {formatStatus(player.status)}
                </span>
              </div>
            </div>
            <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:hover:bg-white/[0.06]" title="Close player detail">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="overflow-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <p className="text-xs font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">DK points</p>
              <p className="mt-2 text-3xl font-black">{formatPoints(score.total)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <p className="text-xs font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Scoring mix</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Holes {formatPoints(score.holePoints)} / {score.placementPointsStatus === 'projected' ? 'Projected place' : 'Place'}{' '}
                {formatPoints(score.placementPoints)} / Bonus{' '}
                {formatPoints(score.streakBonus + score.bogeyFreeBonus + score.allRoundsUnder70Bonus + score.holeInOneBonus)}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            {player.rounds.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
                Round-by-round scoring is not available from this source yet.
              </div>
            ) : (
              player.rounds.map((round) => (
                <section key={round.round} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-black">Round {round.round}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Total {round.totalStrokes ?? '-'} / {formatScoreToPar(round.scoreToPar)}
                    </p>
                  </div>
                  {round.holes.length === 0 ? (
                    <p className="mt-3 rounded-xl bg-white/70 p-3 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
                      Hole-by-hole data is not available for this round yet.
                    </p>
                  ) : (
                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {round.holes.map((hole) => (
                        <div key={`${round.round}-${hole.hole}`} className="rounded-2xl border border-slate-200 bg-white/80 p-3 text-center text-xs dark:border-white/10 dark:bg-slate-900/70">
                          <p className="font-black text-slate-500 dark:text-slate-400">H{hole.hole}</p>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Par {hole.par}</p>
                          <p className="mt-1 text-lg font-black">{hole.strokes ?? '-'}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ))
            )}
            {!hasHoleData && player.rounds.length > 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
                This source has round summaries, but full hole scoring is not available yet.
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
