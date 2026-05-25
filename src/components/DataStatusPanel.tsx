import { Database, RefreshCw } from 'lucide-react';
import type { DataSourceName, Tournament } from '../data/types';
import type { StorageStatus } from '../storage/types';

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
  onRefresh,
}: DataStatusPanelProps) {
  return (
    <aside className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900">
      <div className="flex items-center gap-2">
        <Database size={18} className="text-fairway-700" />
        <h2 className="text-lg font-semibold">Data source</h2>
      </div>
      <label className="mt-4 block text-sm font-semibold text-slate-700 dark:text-slate-200">
        Source mode
        <select
          value={selectedSource}
          onChange={(event) => onSourceChange(event.target.value as SelectableDataSource)}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal dark:border-white/10 dark:bg-slate-950"
        >
          <option value="mock">Mock</option>
          <option value="espn">ESPN Live</option>
        </select>
      </label>
      <dl className="mt-4 grid gap-3 text-sm">
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-200">Source</dt>
          <dd className="text-slate-600 dark:text-slate-400">{sourceName === 'espn' ? 'ESPN Live' : 'Mock'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-200">Adapter</dt>
          <dd className="text-slate-600 dark:text-slate-400">{description}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-200">Last successful load</dt>
          <dd className="text-slate-600 dark:text-slate-400">{lastSuccessfulLoadAt ? new Date(lastSuccessfulLoadAt).toLocaleString() : 'Not loaded yet'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-200">Normalized shape</dt>
          <dd className="text-slate-600 dark:text-slate-400">{tournament ? `${tournament.players.length} players loaded` : 'Waiting for tournament data'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-200">Unmatched fantasy players</dt>
          <dd className="text-slate-600 dark:text-slate-400">
            {unmatchedRosterNames.length === 0 ? 'None' : unmatchedRosterNames.join(', ')}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700 dark:text-slate-200">Team storage</dt>
          <dd className="text-slate-600 dark:text-slate-400">
            <span className={storageStatus.isShared ? 'font-semibold text-fairway-700 dark:text-fairway-300' : 'font-semibold'}>
              {storageStatus.label}
            </span>
            <span className="mt-1 block">{storageStatus.detail}</span>
          </dd>
        </div>
      </dl>
      {error && <p className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
      {storageStatus.error && (
        <p className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          {storageStatus.error}
        </p>
      )}
      <button onClick={onRefresh} className="mt-4 inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50 dark:border-white/10 dark:hover:bg-slate-800">
        <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        Refresh {selectedSource === 'espn' ? 'ESPN Live' : 'mock data'}
      </button>
    </aside>
  );
}
