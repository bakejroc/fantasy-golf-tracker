import { Database, RefreshCw } from 'lucide-react';
import type { DataSourceName, Tournament } from '../data/types';
import { createLegacySlateOption } from '../storage/slateHelpers';
import type { SlateOption, StorageStatus } from '../storage/types';
import { Card } from './ui/Card';
import { Chip } from './ui/Chip';

type SelectableDataSource = Extract<DataSourceName, 'mock' | 'espn'>;

interface DataStatusPanelProps {
  sourceName: DataSourceName;
  description: string;
  selectedSource: SelectableDataSource;
  onSourceChange: (source: SelectableDataSource) => void;
  tournament?: Tournament;
  isLoading: boolean;
  error?: string;
  lastSuccessfulLoadAt?: string;
  unmatchedRosterNames: string[];
  storageStatus: StorageStatus;
  slateOptions: SlateOption[];
  selectedSlateId: string;
  onSlateChange: (slateId: string) => void;
  onRefresh: () => void;
}

export function DataStatusPanel({
  sourceName,
  description,
  selectedSource,
  onSourceChange,
  tournament,
  isLoading,
  error,
  lastSuccessfulLoadAt,
  unmatchedRosterNames,
  storageStatus,
  slateOptions,
  selectedSlateId,
  onSlateChange,
  onRefresh,
}: DataStatusPanelProps) {
  const displayedSlateOptions = slateOptions.length > 0 ? slateOptions : [createLegacySlateOption()];
  const feedLabel = isLoading
    ? 'Loading'
    : error
      ? 'Unavailable'
      : !tournament
        ? 'Not loaded'
        : sourceName === 'espn'
          ? 'ESPN scores'
          : 'Mock data';
  const feedTone = error && !isLoading ? 'warn' : 'info';

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Database size={18} className="text-emerald-500" />
          <h2 className="text-lg font-black">Data source</h2>
        </div>
        <span role="status"><Chip tone={feedTone}>{feedLabel}</Chip></span>
      </div>
      <label className="mt-4 block text-sm font-black text-slate-700 dark:text-slate-200">
        Source mode
        <select
          value={selectedSource}
          onChange={(event) => onSourceChange(event.target.value as SelectableDataSource)}
          className="mt-1 w-full rounded-2xl border border-slate-200 bg-white/80 px-3 py-2.5 font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
        >
          <option value="mock">Mock</option>
          <option value="espn">ESPN Live</option>
        </select>
      </label>
      <label className="mt-3 block text-sm font-black text-slate-700 dark:text-slate-200">
        Slate
        <select
          value={selectedSlateId}
          onChange={(event) => onSlateChange(event.target.value)}
          className="mt-1 w-full rounded-2xl border border-slate-200 bg-white/80 px-3 py-2.5 font-semibold shadow-sm dark:border-white/10 dark:bg-slate-950"
        >
          {displayedSlateOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <dl className="mt-4 grid gap-3 text-sm">
        <div>
          <dt className="font-black text-slate-700 dark:text-slate-200">Source</dt>
          <dd className="text-slate-600 dark:text-slate-400">{sourceName === 'espn' ? 'ESPN Live' : 'Mock'}</dd>
        </div>
        <div>
          <dt className="font-black text-slate-700 dark:text-slate-200">Adapter</dt>
          <dd className="text-slate-600 dark:text-slate-400">{description}</dd>
        </div>
        <div>
          <dt className="font-black text-slate-700 dark:text-slate-200">Last successful load</dt>
          <dd className="text-slate-600 dark:text-slate-400">{lastSuccessfulLoadAt ? new Date(lastSuccessfulLoadAt).toLocaleString() : 'Not loaded yet'}</dd>
        </div>
        <div>
          <dt className="font-black text-slate-700 dark:text-slate-200">Normalized shape</dt>
          <dd className="text-slate-600 dark:text-slate-400">{tournament ? `${tournament.players.length} players loaded` : 'Waiting for tournament data'}</dd>
        </div>
        <div>
          <dt className="font-black text-slate-700 dark:text-slate-200">Unmatched fantasy players</dt>
          <dd className="text-slate-600 dark:text-slate-400">
            {unmatchedRosterNames.length === 0 ? 'None' : unmatchedRosterNames.join(', ')}
          </dd>
        </div>
        <div>
          <dt className="font-black text-slate-700 dark:text-slate-200">Team storage</dt>
          <dd className="text-slate-600 dark:text-slate-400">
            <span className={storageStatus.isShared ? 'font-semibold text-fairway-700 dark:text-fairway-300' : 'font-semibold'}>
              {storageStatus.label}
            </span>
            <span className="mt-1 block">{storageStatus.detail}</span>
          </dd>
        </div>
        <div>
          <dt className="font-black text-slate-700 dark:text-slate-200">Selected slate</dt>
          <dd className="text-slate-600 dark:text-slate-400">
            {displayedSlateOptions.find((option) => option.id === selectedSlateId)?.detail ?? 'Selected tournament slate'}
          </dd>
        </div>
      </dl>
      {error && <p className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
      {storageStatus.error && (
        <p className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          {storageStatus.error}
        </p>
      )}
      <button type="button" onClick={onRefresh} disabled={isLoading} className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-sm font-black shadow-sm hover:bg-white disabled:cursor-wait disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]">
        <RefreshCw size={16} aria-hidden="true" className={isLoading ? 'motion-safe:animate-spin' : ''} />
        Refresh {selectedSource === 'espn' ? 'ESPN Live' : 'mock data'}
      </button>
    </Card>
  );
}
