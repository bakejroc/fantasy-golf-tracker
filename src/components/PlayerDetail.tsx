import { X } from 'lucide-react';
import type { Player } from '../data/types';
import { scorePlayerDraftKings } from '../scoring/draftKings';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';

interface PlayerDetailProps {
  player: Player;
  onClose: () => void;
}

export function PlayerDetail({ player, onClose }: PlayerDetailProps) {
  const score = scorePlayerDraftKings(player);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="mx-auto flex max-h-[92vh] max-w-4xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 dark:border-white/10">
          <div>
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{player.country}</p>
            <h2 className="text-2xl font-black">{player.name}</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Pos {player.position ?? '-'} - {formatScoreToPar(player.scoreToPar)} - Thru {player.thru}
            </p>
          </div>
          <button onClick={onClose} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Close player detail">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md bg-slate-100 p-3 dark:bg-slate-800">
              <p className="text-xs uppercase text-slate-500 dark:text-slate-400">DK points</p>
              <p className="text-2xl font-black">{formatPoints(score.total)}</p>
            </div>
            <div className="rounded-md bg-slate-100 p-3 dark:bg-slate-800">
              <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Hole points</p>
              <p className="text-2xl font-black">{formatPoints(score.holePoints)}</p>
            </div>
            <div className="rounded-md bg-slate-100 p-3 dark:bg-slate-800">
              <p className="text-xs uppercase text-slate-500 dark:text-slate-400">
                {score.placementPointsStatus === 'projected' ? 'Projected placement' : 'Placement'}
              </p>
              <p className="text-2xl font-black">{formatPoints(score.placementPoints)}</p>
            </div>
            <div className="rounded-md bg-slate-100 p-3 dark:bg-slate-800">
              <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Status</p>
              <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${statusClassName(player.status)}`}>{formatStatus(player.status)}</span>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            {player.rounds.length === 0 ? (
              <p className="rounded-md bg-slate-100 p-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">No round-by-round data is available from this source yet.</p>
            ) : (
              player.rounds.map((round) => (
                <div key={round.round} className="rounded-md border border-slate-200 p-4 dark:border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-bold">Round {round.round}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Total {round.totalStrokes ?? '-'} - {formatScoreToPar(round.scoreToPar)}
                    </p>
                  </div>
                  {round.holes.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No hole-level data for this round.</p>
                  ) : (
                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-9">
                      {round.holes.map((hole) => (
                        <div key={`${round.round}-${hole.hole}`} className="rounded-md bg-slate-100 p-2 text-center text-xs dark:bg-slate-800">
                          <p className="font-bold">H{hole.hole}</p>
                          <p className="text-slate-500 dark:text-slate-400">Par {hole.par}</p>
                          <p>{hole.strokes ?? '-'}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
