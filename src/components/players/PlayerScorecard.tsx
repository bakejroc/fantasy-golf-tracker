import { useMemo, useState } from 'react';
import { scorePlayerDraftKings } from '../../scoring/draftKings';
import type { HoleResult, Player, RoundResult, Tournament } from '../../data/types';
import { formatScoreToPar } from '../../utils/formatting';
import { EmptyState } from '../ui/EmptyState';

interface PlayerScorecardProps {
  player: Player;
  tournamentStatus?: Tournament['status'];
}

const scoreToSymbol = (hole: HoleResult): string => {
  if (hole.strokes === undefined) return '-';
  const delta = hole.strokes - hole.par;
  if (delta <= -3) return 'triple-circle';
  if (delta === -2) return 'double-circle';
  if (delta === -1) return 'circle';
  if (delta === 1) return 'square';
  if (delta === 2) return 'double-square';
  if (delta > 2) return 'triple-square';
  return 'plain';
};

const scoreToParLabel = (hole: HoleResult): string => {
  if (hole.strokes === undefined) return '-';
  return formatScoreToPar(hole.strokes - hole.par);
};

function ScoreMark({ hole }: { hole: HoleResult }) {
  const symbol = scoreToSymbol(hole);
  const value = hole.strokes ?? '-';
  const baseClass = 'inline-grid h-7 w-7 place-items-center text-sm font-black';

  if (symbol === 'circle') return <span className={`${baseClass} rounded-full border border-slate-400`}>{value}</span>;
  if (symbol === 'double-circle') return <span className={`${baseClass} rounded-full border-2 border-double border-emerald-500`}>{value}</span>;
  if (symbol === 'triple-circle') return <span className={`${baseClass} rounded-full border-[3px] border-emerald-500 shadow-[0_0_0_2px_rgba(16,185,129,0.24)]`}>{value}</span>;
  if (symbol === 'square') return <span className={`${baseClass} border border-slate-500`}>{value}</span>;
  if (symbol === 'double-square') return <span className={`${baseClass} border-2 border-double border-rose-500`}>{value}</span>;
  if (symbol === 'triple-square') return <span className={`${baseClass} border-[3px] border-rose-500 shadow-[0_0_0_2px_rgba(244,63,94,0.22)]`}>{value}</span>;
  return <span className={`${baseClass}`}>{value}</span>;
}

const getRoundLabel = (round: RoundResult) => `Round ${round.round}`;

const getLatestRoundNumber = (player: Player): number | undefined =>
  [...player.rounds]
    .reverse()
    .find((round) => round.holes.length > 0 || Number.isFinite(round.totalStrokes) || Number.isFinite(round.scoreToPar))?.round;

const getCompletedHoleNumbers = (player: Player, round: RoundResult): Set<number> | undefined => {
  if (player.thru === 'F') return undefined;
  const latestRoundNumber = getLatestRoundNumber(player);
  if (round.round !== latestRoundNumber) return undefined;
  if (player.thru <= 0 || player.thru >= round.holes.length) return undefined;

  const startTee = player.startTee ?? 1;
  const playOrder =
    startTee === 10
      ? [...round.holes.filter((hole) => hole.hole >= 10), ...round.holes.filter((hole) => hole.hole < 10)]
      : [...round.holes].sort((left, right) => left.hole - right.hole);

  return new Set(playOrder.slice(0, player.thru).map((hole) => hole.hole));
};

const hideUnplayedHole = (hole: HoleResult): HoleResult => ({ ...hole, strokes: undefined, isHoleInOne: false });

export function PlayerScorecard({ player, tournamentStatus }: PlayerScorecardProps) {
  const dk = scorePlayerDraftKings(player, tournamentStatus);
  const bonus = dk.bogeyFreeBonus + dk.streakBonus + dk.holeInOneBonus + dk.allRoundsUnder70Bonus;
  const roundsWithData = useMemo(() => player.rounds.filter((round) => round.holes.length > 0), [player.rounds]);
  const [selectedRoundNumber, setSelectedRoundNumber] = useState(roundsWithData.at(-1)?.round ?? player.rounds.at(-1)?.round ?? 1);
  const selectedRound = player.rounds.find((round) => round.round === selectedRoundNumber) ?? player.rounds[0];
  const completedHoleNumbers = selectedRound ? getCompletedHoleNumbers(player, selectedRound) : undefined;
  const holes = (selectedRound?.holes ?? []).map((hole) =>
    completedHoleNumbers && !completedHoleNumbers.has(hole.hole) ? hideUnplayedHole(hole) : hole,
  );
  const completedHoles = holes.filter((hole) => hole.strokes !== undefined);
  const displayedTotalStrokes =
    selectedRound?.totalStrokes && !completedHoleNumbers
      ? selectedRound.totalStrokes
      : completedHoles.length > 0
        ? completedHoles.reduce((sum, hole) => sum + (hole.strokes ?? 0), 0)
        : undefined;

  if (player.rounds.length === 0) {
    return <EmptyState title="Scorecard not available yet" message="This source does not have round-by-round scoring for this player." />;
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Scorecard</p>
          <h3 className="mt-1 text-lg font-black">{player.name}</h3>
        </div>
        <label className="text-sm font-black text-slate-600 dark:text-slate-300">
          Round
          <select
            value={selectedRoundNumber}
            onChange={(event) => setSelectedRoundNumber(Number(event.target.value))}
            className="ml-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-black dark:border-white/10 dark:bg-slate-950"
          >
            {player.rounds.map((round) => (
              <option key={round.round} value={round.round}>
                {getRoundLabel(round)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {[['Holes', dk.holePoints], [dk.placementPointsStatus === 'projected' ? 'Projected place' : 'Place', dk.placementPoints],
          ['Bonuses',bonus], ['Total DK',dk.total]].map(([label,points]) =>
          <div className="rounded-lg bg-white p-2 dark:bg-slate-800" key={label}>
            <dt className="text-xs text-slate-500 dark:text-slate-300">{label}</dt>
            <dd className="text-lg font-bold">{points}</dd>
          </div>)}
      </dl>
      {bonus > 0 && <p className="mt-2 text-xs">Streaks +{dk.streakBonus} · Bogey free +{dk.bogeyFreeBonus} · Under 70 +{dk.allRoundsUnder70Bonus} · Aces +{dk.holeInOneBonus}</p>}
      {holes.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="Hole scoring not available yet" message="This round has summary scoring, but the source has not provided hole-by-hole data." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <div className="grid grid-cols-6 gap-1 md:hidden">
            {holes.map(hole => <div key={hole.hole} className="flex flex-col items-center gap-1 rounded bg-white py-2 dark:bg-slate-800">
              <small className="text-slate-500 dark:text-slate-300">H{hole.hole}</small>
              <ScoreMark hole={hole}/><small>{scoreToParLabel(hole)}</small>
            </div>)}
            <p className="col-span-6 mt-2 text-sm font-bold">{displayedTotalStrokes ?? '—'} strokes · {formatScoreToPar(selectedRound?.scoreToPar)} to par</p>
          </div>
          <table className="hidden md:table w-full min-w-[820px] border-separate border-spacing-0 text-center text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="border-b border-slate-200 px-2 py-2 text-left dark:border-white/10">Hole</th>
                {holes.map((hole) => (
                  <th key={hole.hole} className="border-b border-slate-200 px-2 py-2 dark:border-white/10">{hole.hole}</th>
                ))}
                <th className="border-b border-slate-200 px-2 py-2 dark:border-white/10">Tot</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border-b border-slate-200 px-2 py-2 text-left font-black text-slate-500 dark:border-white/10">Par</td>
                {holes.map((hole) => (
                  <td key={hole.hole} className="border-b border-slate-200 px-2 py-2 dark:border-white/10">{hole.par}</td>
                ))}
                <td className="border-b border-slate-200 px-2 py-2 font-black dark:border-white/10">{holes.reduce((sum, hole) => sum + hole.par, 0)}</td>
              </tr>
              <tr>
                <td className="border-b border-slate-200 px-2 py-2 text-left font-black text-slate-500 dark:border-white/10">Score</td>
                {holes.map((hole) => (
                  <td key={hole.hole} className="border-b border-slate-200 px-2 py-2 dark:border-white/10"><ScoreMark hole={hole} /></td>
                ))}
                <td className="border-b border-slate-200 px-2 py-2 font-black dark:border-white/10">{displayedTotalStrokes ?? '-'}</td>
              </tr>
              <tr>
                <td className="px-2 py-2 text-left font-black text-slate-500">Status</td>
                {holes.map((hole) => (
                  <td key={hole.hole} className="px-2 py-2 font-black">{scoreToParLabel(hole)}</td>
                ))}
                <td className="px-2 py-2 font-black">{formatScoreToPar(selectedRound?.scoreToPar)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Circles mark birdie-or-better. Squares mark bogey-or-worse. More rings mean a bigger score swing.
          </p>
        </div>
      )}
    </div>
  );
}
