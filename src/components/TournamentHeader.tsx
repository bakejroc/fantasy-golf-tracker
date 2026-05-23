import { CalendarDays, Flag, MapPin } from 'lucide-react';
import type { Tournament } from '../data/types';

interface TournamentHeaderProps {
  tournament: Tournament;
}

export function TournamentHeader({ tournament }: TournamentHeaderProps) {
  return (
    <header className="rounded-lg bg-ink px-5 py-5 text-white shadow-soft sm:px-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-pin">Fantasy Golf Tracker</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{tournament.name}</h1>
          <div className="mt-4 flex flex-wrap gap-3 text-sm text-white/80">
            <span className="inline-flex items-center gap-2">
              <Flag size={16} /> Round {tournament.currentRound}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin size={16} /> {tournament.course}, {tournament.location}
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={16} /> Updated {new Date(tournament.updatedAt).toLocaleString()}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-md bg-white/10 px-4 py-3">
            <p className="text-2xl font-bold">{tournament.players.length}</p>
            <p className="text-xs uppercase text-white/70">Golfers</p>
          </div>
          <div className="rounded-md bg-white/10 px-4 py-3">
            <p className="text-2xl font-bold">{tournament.players.filter((player) => player.status === 'active').length}</p>
            <p className="text-xs uppercase text-white/70">Active</p>
          </div>
          <div className="rounded-md bg-white/10 px-4 py-3">
            <p className="text-2xl font-bold">{tournament.status}</p>
            <p className="text-xs uppercase text-white/70">Status</p>
          </div>
        </div>
      </div>
    </header>
  );
}
