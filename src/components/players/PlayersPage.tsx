import { Search } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import type { Player, TeamSummary } from '../../data/types';
import { getPlayerLeaderboardRows, type PlayerSortKey } from '../../utils/dashboard';
import { getPlayerExposureRows } from '../../utils/exposure';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../../utils/formatting';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';
import { PlayerScorecard } from './PlayerScorecard';

interface PlayersPageProps {
  players: Player[];
  summaries: TeamSummary[];
}

const initials = (name: string): string =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function PlayersPage({ players, summaries }: PlayersPageProps) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<PlayerSortKey>('position');
  const [expandedPlayerId, setExpandedPlayerId] = useState<string>();

  const exposureByPlayerId = useMemo(
    () => new Map(getPlayerExposureRows(players, summaries).map((row) => [row.player.id, row])),
    [players, summaries],
  );

  const rows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return getPlayerLeaderboardRows(players, sortKey).filter((row) => {
      if (!normalizedQuery) return true;
      return `${row.player.name} ${row.player.country} ${row.player.status}`.toLowerCase().includes(normalizedQuery);
    });
  }, [players, query, sortKey]);

  return (
    <>
      <Card>
        <div className="flex flex-col gap-4 border-b border-slate-200/70 p-5 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight">Players</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Click any player to inspect round and hole scoring. Exposure only appears for players used in fantasy teams.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px] lg:w-[540px]">
            <label className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full rounded-full border border-slate-200 bg-white/80 py-2.5 pl-9 pr-3 text-sm font-semibold shadow-sm dark:border-white/10 dark:bg-white/[0.04]"
                placeholder="Search players"
              />
            </label>
            <select
              value={sortKey}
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
            <table className="w-full min-w-[980px] border-separate border-spacing-0 text-left text-sm">
              <thead className="bg-slate-50/90 text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                <tr>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Rank</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Player</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Total</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Thru</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">DK Pts</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Our Exp</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Field Exp</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Leverage</th>
                  <th className="border-b border-slate-200/70 px-4 py-3 dark:border-white/10">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const exposure = exposureByPlayerId.get(row.player.id);
                  return (
                    <Fragment key={row.player.id}>
                      <tr
                        onClick={() => setExpandedPlayerId((current) => (current === row.player.id ? undefined : row.player.id))}
                        className="cursor-pointer hover:bg-emerald-50/70 dark:hover:bg-emerald-400/5"
                      >
                        <td className="border-b border-slate-100 px-4 py-3 font-black text-slate-400 dark:border-white/10">#{row.player.position ?? index + 1}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                          <div className="flex items-center gap-3">
                            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-sky-100 font-black text-sky-700 dark:bg-sky-400/10 dark:text-sky-200">
                              {initials(row.player.name)}
                            </span>
                            <span>
                              <span className="block font-black">{row.player.name}</span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">{row.player.country}</span>
                            </span>
                          </div>
                        </td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatScoreToPar(row.player.scoreToPar)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">{row.player.thru}</td>
                        <td className="border-b border-slate-100 px-4 py-3 font-black dark:border-white/10">{formatPoints(row.dkPoints)}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                          {exposure ? <Chip tone={exposure.ourExposure >= 50 ? 'warn' : 'good'}>{exposure.ourExposure}%</Chip> : ''}
                        </td>
                        <td className="border-b border-slate-100 px-4 py-3 text-slate-400 dark:border-white/10">{exposure?.fieldExposure ?? ''}</td>
                        <td className="border-b border-slate-100 px-4 py-3 text-slate-400 dark:border-white/10">{exposure?.leverage ?? ''}</td>
                        <td className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-black ${statusClassName(row.player.status)}`}>
                            {formatStatus(row.player.status)}
                          </span>
                        </td>
                      </tr>
                      {expandedPlayerId === row.player.id && (
                        <tr>
                          <td colSpan={9} className="border-b border-slate-100 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.025]">
                            <PlayerScorecard player={row.player} />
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
