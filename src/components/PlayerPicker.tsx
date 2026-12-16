import { matchTeamRoster } from '../utils/playerMatching';
import { Search, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FantasyTeam, Player } from '../data/types';
import { formatScoreToPar, formatStatus } from '../utils/formatting';

interface PlayerPickerProps {
  teams: FantasyTeam[];
  players: Player[];
  canEdit?: boolean;
  disabledReason?: string;
  onAddGolfer: (teamId: string, playerId: string) => void;
}

export function PlayerPicker({ teams, players, canEdit = true, disabledReason, onAddGolfer }: PlayerPickerProps) {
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

  const chosen = teams.find(team => team.id === teamId);
  const picks = new Set(chosen ? matchTeamRoster(chosen, players).map(match => match.player?.id) : []);
  const full = !!chosen && chosen.golferIds.length >= 6;
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/78">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black">Player picker</h2>
        <Search size={18} className="text-slate-400" />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2.5 font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
          placeholder="Search golfers"
        />
        <select value={teamId} onChange={(event) => setTeamId(event.target.value)} className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2.5 font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950">
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 grid max-h-80 gap-2 overflow-auto pr-1">
        {full && <p className="text-sm">All six spots are filled. Remove a golfer to free a spot.</p>}
        {!canEdit && disabledReason && <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">{disabledReason}</p>}
        {teams.length === 0 ? (
          <p className="rounded-2xl bg-slate-100 p-3 text-sm text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">Create a team before adding golfers.</p>
        ) : filteredPlayers.length === 0 ? (
          <p className="rounded-2xl bg-slate-100 p-3 text-sm text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">No golfers match that search.</p>
        ) : (
          filteredPlayers.map((player) => {
            const selected = picks.has(player.id);
            return (
              <div key={player.id} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl border border-slate-200 bg-white/60 p-3 dark:border-white/10 dark:bg-white/[0.04]">
                <div>
                  <p className="font-semibold">{player.name}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {player.country} - {formatScoreToPar(player.scoreToPar)} - {formatStatus(player.status)}
                  </p>
                </div>
                <button
                  onClick={() => onAddGolfer(teamId, player.id)}
                  disabled={selected || full || !canEdit}
                  className="rounded-full bg-slate-950 p-2 text-white disabled:cursor-not-allowed disabled:bg-stone-300 dark:bg-white dark:text-slate-950"
                  title={!canEdit ?  'Editing unavailable' : full ? 'Lineup full' : selected ? 'Already on team' : 'Add golfer'}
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
