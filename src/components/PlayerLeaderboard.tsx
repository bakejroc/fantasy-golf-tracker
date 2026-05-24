import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Player } from '../data/types';
import { getPlayerLeaderboardRows, type PlayerSortKey } from '../utils/dashboard';
import { formatPoints, formatScoreToPar, formatStatus, statusClassName } from '../utils/formatting';
import { PlayerDetail } from './PlayerDetail';
import { Card } from './ui/Card';

interface PlayerLeaderboardProps {
  players: Player[];
}

export function PlayerLeaderboard({ players }: PlayerLeaderboardProps) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<PlayerSortKey>('position');
  const [selectedPlayer, setSelectedPlayer] = useState<Player>();

  const rows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return getPlayerLeaderboardRows(players, sortKey).filter((row) => {
      if (!normalizedQuery) return true;
      return `${row.player.name} ${row.player.country} ${row.player.status}`.toLowerCase().includes(normalizedQuery);
    });
  }, [players, query, sortKey]);

  return (
    <>
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-black">Individual Player Leaderboard</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Search, sort, and click a player for round details.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px] lg:w-[520px]">
            <label className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm dark:border-white/10 dark:bg-slate-950"
                placeholder="Search players"
              />
            </label>
            <select
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as PlayerSortKey)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-slate-950"
            >
              <option value="position">Position</option>
              <option value="score">Score</option>
              <option value="dkPoints">DK points</option>
              <option value="status">Status</option>
              <option value="name">Name</option>
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-2">
          {rows.map((row, index) => (
            <button
              key={row.player.id}
              onClick={() => setSelectedPlayer(row.player)}
              className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-left hover:border-blue-300 hover:bg-blue-50 dark:border-white/10 dark:bg-slate-800/60 dark:hover:border-blue-300/60 dark:hover:bg-blue-950/40 sm:grid-cols-[auto_1fr_auto_auto] sm:items-center"
            >
              <span className="text-lg font-black text-slate-400">#{index + 1}</span>
              <div>
                <p className="font-bold">{row.player.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{row.player.country}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <span>Pos {row.player.position ?? '-'}</span>
                <span>{formatScoreToPar(row.player.scoreToPar)}</span>
                <span>Thru {row.player.thru}</span>
              </div>
              <div className="flex items-center gap-2 sm:justify-end">
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusClassName(row.player.status)}`}>{formatStatus(row.player.status)}</span>
                <span className="font-black">{formatPoints(row.dkPoints)}</span>
              </div>
            </button>
          ))}
          {rows.length === 0 && <p className="rounded-md bg-slate-100 p-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">No players match that search.</p>}
        </div>
      </Card>
      {selectedPlayer && <PlayerDetail player={selectedPlayer} onClose={() => setSelectedPlayer(undefined)} />}
    </>
  );
}
