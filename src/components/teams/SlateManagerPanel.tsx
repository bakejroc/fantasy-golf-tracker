import { CalendarDays, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TournamentCalendarEvent } from '../../data/types';
import type { SlateOption, StorageStatus } from '../../storage/types';
import { filterTournamentCalendarEvents, getTournamentCalendarLabel, type SlateManagerFilter } from '../../utils/slateManager';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';

interface SlateManagerPanelProps {
  events: TournamentCalendarEvent[];
  selectedEventId?: string;
  selectedSlate?: SlateOption;
  storageStatus: StorageStatus;
  calendarError?: string;
  isCalendarLoading: boolean;
  teamCount: number;
  exposureCount: number;
  outrightCount: number;
  onEventSelect: (eventId: string) => void;
}

const filterOptions: Array<{ value: SlateManagerFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'current', label: 'Current' },
  { value: 'past', label: 'Past' },
  { value: 'upcoming', label: 'Upcoming' },
];

const statusTone = (status: TournamentCalendarEvent['status']) => {
  if (status === 'current') return 'good';
  if (status === 'upcoming') return 'info';
  return 'neutral';
};

export function SlateManagerPanel({
  events,
  selectedEventId,
  selectedSlate,
  storageStatus,
  calendarError,
  isCalendarLoading,
  teamCount,
  exposureCount,
  outrightCount,
  onEventSelect,
}: SlateManagerPanelProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SlateManagerFilter>('all');
  const filteredEvents = useMemo(() => filterTournamentCalendarEvents(events, query, filter), [events, filter, query]);
  const selectedEvent = events.find((event) => event.sourceEventId === selectedEventId);

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-emerald-500" />
            <h2 className="text-xl font-black">Slate Manager</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pick the real ESPN tournament before uploading lineups or replacing a shared slate.
          </p>
        </div>
        <Chip tone={storageStatus.isShared ? 'good' : 'info'}>{storageStatus.isShared ? 'Shared slates' : 'Local slate'}</Chip>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <label className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tournaments or ESPN event ID"
            className="w-full rounded-2xl border border-slate-200 bg-white/80 py-2.5 pl-9 pr-3 text-sm font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={
                filter === option.value
                  ? 'rounded-full bg-slate-950 px-3 py-2 text-xs font-black text-white dark:bg-white dark:text-slate-950'
                  : 'rounded-full border border-slate-200 bg-white/70 px-3 py-2 text-xs font-black text-slate-600 hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <div className="max-h-72 overflow-auto rounded-2xl border border-slate-200 dark:border-white/10">
          {isCalendarLoading ? (
            <div className="p-4 text-sm font-semibold text-slate-500 dark:text-slate-400">Loading ESPN tournament calendar...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-4">
              <EmptyState title="No tournaments found" message="Try another search or filter. Saved Supabase slates still remain available." />
            </div>
          ) : (
            filteredEvents.map((event) => (
              <button
                key={event.sourceEventId}
                type="button"
                onClick={() => onEventSelect(event.sourceEventId)}
                className={
                  event.sourceEventId === selectedEventId
                    ? 'flex w-full items-center justify-between gap-3 border-b border-slate-100 bg-emerald-50 px-4 py-3 text-left dark:border-white/10 dark:bg-emerald-400/10'
                    : 'flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/[0.04]'
                }
              >
                <span>
                  <span className="block font-black">{event.name}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    ESPN {event.sourceEventId} / {new Date(event.startsAt).toLocaleDateString()}
                  </span>
                </span>
                <Chip tone={statusTone(event.status)}>{event.status}</Chip>
              </button>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Selected tournament</p>
          <h3 className="mt-2 text-lg font-black">{getTournamentCalendarLabel(selectedEvent)}</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Slate: {selectedSlate?.label ?? (storageStatus.isShared ? 'Select a tournament to create/reuse a slate' : 'Local Browser Slate')}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/50">
              <p className="text-lg font-black">{teamCount}</p>
              <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">Teams</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/50">
              <p className="text-lg font-black">{exposureCount}</p>
              <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">Exposures</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950/50">
              <p className="text-lg font-black">{outrightCount}</p>
              <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">Outrights</p>
            </div>
          </div>
          {calendarError && (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              {calendarError}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
