import { Database, RefreshCw } from 'lucide-react';
import type { DataSourceName, Tournament } from '../data/types';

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
  onRefresh,
}: DataStatusPanelProps) {
  return (
    <aside className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <Database size={18} className="text-fairway-700" />
        <h2 className="text-lg font-semibold">Data source</h2>
      </div>
      <label className="mt-4 block text-sm font-semibold text-stone-700">
        Source mode
        <select
          value={selectedSource}
          onChange={(event) => onSourceChange(event.target.value as SelectableDataSource)}
          className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 font-normal"
        >
          <option value="mock">Mock</option>
          <option value="espn">ESPN Live</option>
        </select>
      </label>
      <dl className="mt-4 grid gap-3 text-sm">
        <div>
          <dt className="font-semibold text-stone-700">Source</dt>
          <dd className="text-stone-600">{sourceName === 'espn' ? 'ESPN Live' : 'Mock'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-stone-700">Adapter</dt>
          <dd className="text-stone-600">{description}</dd>
        </div>
        <div>
          <dt className="font-semibold text-stone-700">Last successful load</dt>
          <dd className="text-stone-600">{lastSuccessfulLoadAt ? new Date(lastSuccessfulLoadAt).toLocaleString() : 'Not loaded yet'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-stone-700">Normalized shape</dt>
          <dd className="text-stone-600">{tournament ? `${tournament.players.length} players loaded` : 'Waiting for tournament data'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-stone-700">Unmatched fantasy players</dt>
          <dd className="text-stone-600">
            {unmatchedRosterNames.length === 0 ? 'None' : unmatchedRosterNames.join(', ')}
          </dd>
        </div>
      </dl>
      {error && <p className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <button onClick={onRefresh} className="mt-4 inline-flex items-center gap-2 rounded-md border border-stone-300 px-3 py-2 font-semibold hover:bg-stone-50">
        <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        Refresh {selectedSource === 'espn' ? 'ESPN Live' : 'mock data'}
      </button>
    </aside>
  );
}
