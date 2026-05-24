import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import type { FantasyTeam } from '../data/types';
import { importedLineupsToTeams, parseLineupRows, type ImportResult, type RawWorkbookRow } from '../importing/lineupImport';

interface LineupImportPanelProps {
  onAppendTeams: (teams: FantasyTeam[]) => void;
  onReplaceTeams: (teams: FantasyTeam[]) => void;
}

const readWorkbookRows = async (file: File): Promise<RawWorkbookRow[]> => {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Workbook did not contain any worksheets.');
  }

  return XLSX.utils.sheet_to_json<RawWorkbookRow>(workbook.Sheets[firstSheetName], {
    header: 1,
    blankrows: true,
    defval: '',
  });
};

export function LineupImportPanel({ onAppendTeams, onReplaceTeams }: LineupImportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>();
  const [importResult, setImportResult] = useState<ImportResult>();
  const [error, setError] = useState<string>();
  const validCount = importResult?.validLineups.length ?? 0;

  const clearImport = () => {
    setFileName(undefined);
    setImportResult(undefined);
    setError(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setError(undefined);
    setImportResult(undefined);
    setFileName(file?.name);

    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setError('Please upload a .xlsx workbook.');
      return;
    }

    try {
      const rows = await readWorkbookRows(file);
      setImportResult(parseLineupRows(rows));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Workbook could not be parsed.');
    }
  };

  const buildTeams = () => importedLineupsToTeams(importResult?.validLineups ?? []);

  const appendTeams = () => {
    onAppendTeams(buildTeams());
    clearImport();
  };

  const replaceTeams = () => {
    onReplaceTeams(buildTeams());
    clearImport();
  };

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet size={20} className="text-fairway-700" />
          <h2 className="text-lg font-semibold">Upload weekly lineups</h2>
        </div>
        {importResult && (
          <button type="button" onClick={clearImport} className="rounded-md p-2 text-stone-500 hover:bg-stone-100" title="Cancel import">
            <X size={18} />
          </button>
        )}
      </div>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-center hover:bg-stone-100">
        <Upload size={24} className="text-stone-500" />
        <span className="mt-2 font-semibold">{fileName ?? 'Choose DraftKings .xlsx workbook'}</span>
        <span className="mt-1 text-sm text-stone-500">First worksheet only, one lineup per row, six golfers per lineup.</span>
        <input ref={fileInputRef} type="file" accept=".xlsx" onChange={handleFileChange} className="sr-only" />
      </label>

      {error && <p className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      {importResult && (
        <div className="mt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-stone-600">
              {validCount} valid lineup{validCount === 1 ? '' : 's'} ready from {importResult.rows.length} preview row{importResult.rows.length === 1 ? '' : 's'}.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={appendTeams}
                disabled={validCount === 0}
                className="rounded-md bg-fairway-700 px-3 py-2 text-sm font-semibold text-white hover:bg-fairway-900 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                Import lineups
              </button>
              <button
                type="button"
                onClick={replaceTeams}
                disabled={validCount === 0}
                className="rounded-md border border-stone-300 px-3 py-2 text-sm font-semibold hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
              >
                Replace current slate
              </button>
              <button type="button" onClick={clearImport} className="rounded-md border border-stone-300 px-3 py-2 text-sm font-semibold hover:bg-stone-50">
                Cancel
              </button>
            </div>
          </div>

          <div className="mt-4 max-h-96 overflow-auto rounded-md border border-stone-200">
            <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left text-sm">
              <thead className="sticky top-0 bg-stone-100 text-xs uppercase text-stone-500">
                <tr>
                  <th className="border-b border-stone-200 px-3 py-2">Status</th>
                  <th className="border-b border-stone-200 px-3 py-2">Lineup</th>
                  <th className="border-b border-stone-200 px-3 py-2">Source row</th>
                  <th className="border-b border-stone-200 px-3 py-2">Golfers</th>
                  <th className="border-b border-stone-200 px-3 py-2">Warnings</th>
                </tr>
              </thead>
              <tbody>
                {importResult.rows.map((row) => (
                  <tr key={row.sourceRowNumber} className={row.isValid ? 'bg-white' : 'bg-amber-50'}>
                    <td className="border-b border-stone-100 px-3 py-2 font-semibold">{row.isValid ? 'Valid' : 'Skipped'}</td>
                    <td className="border-b border-stone-100 px-3 py-2">{row.lineupName ?? '-'}</td>
                    <td className="border-b border-stone-100 px-3 py-2">{row.sourceRowNumber}</td>
                    <td className="border-b border-stone-100 px-3 py-2">
                      {row.golfers.filter(Boolean).length > 0 ? row.golfers.filter(Boolean).join(', ') : '-'}
                    </td>
                    <td className="border-b border-stone-100 px-3 py-2 text-stone-600">
                      {row.warnings.length > 0 ? row.warnings.map((warning) => warning.message).join(' ') : 'None'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
