import { Search, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FantasyTeam, Player } from '../data/types';
import { formatScoreToPar, formatStatus } from '../utils/formatting';

interface PlayerPickerProps {
  teams: FantasyTeam[];
  players: Player[];
  onAddGolfer: (teamId: string, playerId: string) => void;
}

export function PlayerPicker({ teams, players, onAddGolfer }: PlayerPickerProps) {
  const [query, setQuery] = useState('');
  const [teamId, setTeamId] = useState(teams[0]?.id ?? '');

  useEffect(() => {
    if (!teams.some((team) => team.id === teamId)) {
      setTeamId(teams[0]?.id ?? '');
    }
  }, [teamId, teams]);

  const filteredPlayers = useMemo(
    () => players.filter((player) => player.name.toLowerCase().includes(query.toLowerCase())),
    [players, query],
  );

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Player picker</h2>
        <Search size={18} className="text-stone-400" />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="rounded-md border border-stone-300 px-3 py-2"
          placeholder="Search golfers"
        />
        <select value={teamId} onChange={(event) => setTeamId(event.target.value)} className="rounded-md border border-stone-300 px-3 py-2">
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 grid max-h-80 gap-2 overflow-auto pr-1">
        {teams.length === 0 ? (
          <p className="rounded-md bg-stone-100 p-3 text-sm text-stone-600">Create a team before adding golfers.</p>
        ) : filteredPlayers.length === 0 ? (
          <p className="rounded-md bg-stone-100 p-3 text-sm text-stone-600">No golfers match that search.</p>
        ) : (
          filteredPlayers.map((player) => {
            const selected = teams.find((team) => team.id === teamId)?.golferIds.includes(player.id);
            return (
              <div key={player.id} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-md border border-stone-200 p-3">
                <div>
                  <p className="font-semibold">{player.name}</p>
                  <p className="text-sm text-stone-600">
                    {player.country} · {formatScoreToPar(player.scoreToPar)} · {formatStatus(player.status)}
                  </p>
                </div>
                <button
                  onClick={() => onAddGolfer(teamId, player.id)}
                  disabled={selected}
                  className="rounded-md bg-ink p-2 text-white disabled:cursor-not-allowed disabled:bg-stone-300"
                  title={selected ? 'Already on team' : 'Add golfer'}
                >
                  <UserPlus size={18} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
