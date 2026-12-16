import { normalizePlayerName } from '../../utils/playerMatching';
import { Clock3, Search, Star } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import type { Player, SlateExposure, TeamSummary, Tournament } from '../../data/types';
import { getPlayerLeaderboardRows, type PlayerSortKey } from '../../utils/dashboard';
import { getPlayerExposureRows } from '../../utils/exposure';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../../utils/formatting';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';
import { PlayerScorecard } from './PlayerScorecard';

interface PlayersPageProps {
  initialPlayerId?: string;
  players: Player[];
  summaries: TeamSummary[];
  tournamentStatus: Tournament['status'];
  slateExposures: SlateExposure[];
}

const initials = (name: string): string =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const getLatestRound = (player: Player) =>
  [...player.rounds]
    .reverse()
    .find((round) => round.holes.length > 0 || Number.isFinite(round.totalStrokes) || Number.isFinite(round.scoreToPar));

const formatThru = (player: Player): string => {
  if (player.thru === 'F') return '18';
  if (player.thru > 0) return String(player.thru);
  const latestRound = getLatestRound(player);
  return latestRound && Number.isFinite(latestRound.totalStrokes) ? '18' : '0';
};

const formatToday = (player: Player): string => formatScoreToPar(getLatestRound(player)?.scoreToPar);

const getRoundTotal = (player: Player, roundNumber: number): string => {
  const round = player.rounds.find((roundResult) => roundResult.round === roundNumber);
  if (!round || !Number.isFinite(round.totalStrokes)) return '-';
  const hasCompleteHoleData = round.holes.length === 18;
  const hasSummaryOnlyTotal = round.holes.length === 0 && player.roundStatus === 'complete';
  return hasCompleteHoleData || hasSummaryOnlyTotal ? String(round.totalStrokes) : '-';
};

const getTotalStrokes = (player: Player): string => {
  const total = player.rounds.reduce((sum, round) => sum + (Number.isFinite(round.totalStrokes) ? (round.totalStrokes as number) : 0), 0);
  return total > 0 ? String(total) : '-';
};

const formatPercent = (value?: number): string => (value === undefined ? '-' : `${value}%`);

export function PlayersPage({ players, summaries, tournamentStatus, slateExposures, initialPlayerId }: PlayersPageProps) {
  const [query, setQuery] = useState(players.find(player => player.id === initialPlayerId)?.name ?? '');
  const [picked, setPicked] = useState(false);
  const [sortKey, setSortKey] = useState<PlayerSortKey>('position');
  const [expandedPlayerId, setExpandedPlayerId] = useState<string | undefined>(initialPlayerId);

  const exposureByPlayerId = useMemo(
    () => new Map(getPlayerExposureRows(players, summaries, slateExposures).map((row) => [row.player.id, row])),
    [players, summaries, slateExposures],
  );
  const trackedPlayerIds = useMemo(() => new Set(summaries.flatMap((summary) => summary.matchedGolferIds)), [summaries]);
  const teeTimeGroups = useMemo(() => {
    const groups = new Map<string, Player[]>();
    for (const player of players) {
      if (!player.teeTime) continue;
      groups.set(player.teeTime, [...(groups.get(player.teeTime) ?? []), player]);
    }

    return Array.from(groups.entries())
      .map(([teeTime, groupPlayers]) => ({
        teeTime,
        players: groupPlayers.sort((left, right) => {
          const leftTracked = trackedPlayerIds.has(left.id) ? 0 : 1;
          const rightTracked = trackedPlayerIds.has(right.id) ? 0 : 1;
          return leftTracked - rightTracked || left.name.localeCompare(right.name);
        }),
      }))
      .sort((left, right) => {
        const leftTracked = left.players.some((player) => trackedPlayerIds.has(player.id)) ? 0 : 1;
        const rightTracked = right.players.some((player) => trackedPlayerIds.has(player.id)) ? 0 : 1;
        return leftTracked - rightTracked || left.teeTime.localeCompare(right.teeTime);
      });
  }, [players, trackedPlayerIds]);

  const rows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return getPlayerLeaderboardRows(players, sortKey, tournamentStatus).filter((row) => {
      if (picked && !trackedPlayerIds.has(row.player.id)) return false;
      if (!normalizedQuery) return true;
      return normalizePlayerName([row.player.name, row.player.country, row.player.status].join(" ")).includes(normalizePlayerName(normalizedQuery));
    });
  }, [players, query, sortKey, tournamentStatus, picked, trackedPlayerIds]);

  return (
    <>
      {teeTimeGroups.length > 0 && <details className="mb-4"><summary className="cursor-pointer font-semibold">Tee times and groups</summary><Card>
        <div className="flex items-center gap-2 border-b border-slate-200/70 p-5 dark:border-white/10">
          <Clock3 size={18} className="text-emerald-500" />
          <div>
            <h2 className="text-lg font-black">Tee times and groups</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Tracked fantasy players appear first when tee time data is available from the selected source.
            </p>
          </div>
        </div>
        {teeTimeGroups.length === 0 ? (
          <div className="p-5">
            <EmptyState title="Tee times unavailable" message="ESPN has not exposed tee time or group fields in the normalized response for this tournament yet." />
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto p-5">
            {teeTimeGroups.map((group) => (
              <section key={group.teeTime} className="min-w-[260px] rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Tee time</p>
                <h3 className="mt-1 text-lg font-black">{group.teeTime}</h3>
                <div className="mt-3 grid gap-2">
                  {group.players.map((player) => (
                    <div key={player.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/60">
                      <span>
                        <span className="block text-sm font-black">{player.name}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {player.startTee ? `Tee ${player.startTee}` : 'Start tee TBC'}
                          {player.groupId ? ` / Group ${player.groupId}` : ''}
                        </span>
                      </span>
                      {trackedPlayerIds.has(player.id) && <Star size={15} className="fill-amber-400 text-amber-400" />}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </Card></details>}
      <Card>
        <div className="flex flex-col gap-4 border-b border-slate-200/70 p-5 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">Players <button className="segment" aria-pressed={picked} onClick={()=>setPicked(!picked)}>My picks · {trackedPlayerIds.size}</button></h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Select a golfer for hole scores and DraftKings points.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px] lg:w-[540px]">
            <label className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full rounded-full border border-slate-200 bg-white/80 py-2.5 pl-9 pr-3 text-sm font-semibold shadow-sm dark:border-white/10 dark:bg-white/[0.04]"
                type="search" aria-label="Search players" placeholder="Search players"
              />
            </label>
            <select
              aria-label="Sort players" value={sortKey}
              onChange={(event) => setSortKey(event.target.value as PlayerSortKey)}
              className="rounded-full border border-slate-200 bg-white/80 px-3 py-2.5 text-sm font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
            >
              <option value="position">Position</option>
              <option value="score">Score</option>
              <option value="dkPoints">DK points</option>
              <option value="status">Status</option>
              <option value="name">Name</option>
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No players found" message="Try clearing search or refreshing the selected tournament source." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="player-table w-full min-w-[1320px] border-separate border-spacing-0 text-left text-sm">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                <tr>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Rank</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Player</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">To Par</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Thru</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Today</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">R1</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">R2</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">R3</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">R4</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Total</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">DK Pts</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Our Exp</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Field Exp</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">O/U</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const exposure = exposureByPlayerId.get(row.player.id);
                  return (
                    <Fragment key={row.player.id}>
                      <tr
                        onClick={() => setExpandedPlayerId((current) => (current === row.player.id ? undefined : row.player.id))}
                        className="cursor-pointer hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5"
                      >
                        <td className="border-b border-slate-100 px-4 py-3 font-black text-slate-400 dark:border-white/10">{row.player.position ?? '—'}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                          <div className="flex items-center gap-3">
                            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-sky-100 font-black text-sky-700 dark:bg-sky-400/10 dark:text-sky-200">
                              {initials(row.player.name)}
                            </span>
                            <span>
                              <button className="block text-left font-bold" aria-expanded={expandedPlayerId === row.player.id}>{row.player.name}</button>
                              <span className="text-xs text-slate-500 dark:text-slate-400">{row.player.country}</span>
                            </span>
                          </div>
                        </td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatScoreToPar(row.player.scoreToPar)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">{formatThru(row.player)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatToday(row.player)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black text-emerald-600 dark:border-white/10 dark:text-emerald-300">{getRoundTotal(row.player, 1)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black text-emerald-600 dark:border-white/10 dark:text-emerald-300">{getRoundTotal(row.player, 2)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black text-emerald-600 dark:border-white/10 dark:text-emerald-300">{getRoundTotal(row.player, 3)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black text-emerald-600 dark:border-white/10 dark:text-emerald-300">{getRoundTotal(row.player, 4)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{getTotalStrokes(row.player)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatPoints(row.dkPoints)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                          <Chip tone={exposure && exposure.ourExposure >= 50 ? 'warn' : exposure ? 'good' : 'info'}>
                            {formatPercent(exposure?.ourExposure ?? 0)}
                          </Chip>
                        </td>
                        <td className="border-b border-slate-100 px-4 py-3 text-slate-400 dark:border-white/10">{formatPercent(exposure?.fieldExposure)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 text-slate-400 dark:border-white/10">{formatPercent(exposure?.leverage)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-black ${statusClassName(row.player.status)}`}>
                            {formatStatus(row.player.status)}
                          </span>
                        </td>
                      </tr>
                      {expandedPlayerId === row.player.id && (
                        <tr>
                          <td colSpan={15} className="border-b border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.025]">
                            <PlayerScorecard player={row.player} tournamentStatus={tournamentStatus} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
