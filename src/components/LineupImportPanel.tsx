import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import type { FantasyTeam, OutrightPosition, SlateExposure } from '../data/types';
import { importedLineupsToTeams, parseLineupRows, type ImportResult, type RawWorkbookRow } from '../importing/lineupImport';
import { parseExposureSheetRows, type Sheet2ImportResult } from '../importing/sheet2Import';
import { buildReplaceSlateConfirmation } from '../utils/slateManager';
import { ConfirmModal } from './ui/ConfirmModal';

interface LineupImportPanelProps {
  onAppendTeams: (teams: FantasyTeam[], extras: ImportedSlateExtras) => Promise<boolean>;
  onReplaceTeams: (teams: FantasyTeam[], extras: ImportedSlateExtras) => Promise<boolean>;
  canImport?: boolean;
  targetSlateLabel?: string;
  requireReplaceConfirmation?: boolean;
  disabledReason?: string;
}

export interface ImportedSlateExtras {
  exposures: SlateExposure[];
  outrightPositions: OutrightPosition[];
}

interface WorkbookImportData {
  lineupRows: RawWorkbookRow[];
  exposureRows: RawWorkbookRow[];
}

const readWorkbookRows = async (file: File): Promise<WorkbookImportData> => {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Workbook did not contain any worksheets.');
  }

  const exposureSheetName =
    workbook.SheetNames.find((sheetName) => sheetName.toLowerCase().includes('exposure')) ?? workbook.SheetNames[1];

  const sheetToRows = (sheetName?: string): RawWorkbookRow[] => {
    if (!sheetName) return [];
    return XLSX.utils.sheet_to_json<RawWorkbookRow>(workbook.Sheets[sheetName], {
      header: 1,
      blankrows: true,
      defval: '',
    });
  };

  return {
    lineupRows: sheetToRows(firstSheetName),
    exposureRows: sheetToRows(exposureSheetName),
  };
};

export function LineupImportPanel({
  onAppendTeams,
  onReplaceTeams,
  canImport = true,
  targetSlateLabel = 'the selected slate',
  requireReplaceConfirmation = false,
  disabledReason,
}: LineupImportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>();
  const [importResult, setImportResult] = useState<ImportResult>();
  const [sheet2Result, setSheet2Result] = useState<Sheet2ImportResult>();
  const [error, setError] = useState<string>();
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const validCount = importResult?.validLineups.length ?? 0;

  const clearImport = () => {
    setFileName(undefined);
    setImportResult(undefined);
    setSheet2Result(undefined);
    setError(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setError(undefined);
    setImportResult(undefined);
    setSheet2Result(undefined);
    setFileName(file?.name);

    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setError('Please upload a .xlsx workbook.');
      return;
    }

    try {
      const rows = await readWorkbookRows(file);
      setImportResult(parseLineupRows(rows.lineupRows));
      setSheet2Result(parseExposureSheetRows(rows.exposureRows));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Workbook could not be parsed.');
    }
  };

  const buildTeams = () => importedLineupsToTeams(importResult?.validLineups ?? []);
  const buildExtras = (): ImportedSlateExtras => ({
    exposures: sheet2Result?.exposures ?? [],
    outrightPositions: sheet2Result?.outrightPositions ?? [],
  });

  const save = async (handler: typeof onAppendTeams) => {
    if (!canImport || saveInFlight.current || validCount === 0) return;
    saveInFlight.current = true;
    setSaving(true);
    setError(undefined);
    try {
      if (await handler(buildTeams(), buildExtras())) clearImport();
    } catch {
      setError('Upload did not complete. Verify the selected slate before retrying.');
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  };

  const appendTeams = () => { void save(onAppendTeams); };
  const replaceTeams = () => {
    if (!canImport || saveInFlight.current) return;
    if (requireReplaceConfirmation) setShowReplaceConfirm(true);
    else void save(onReplaceTeams);
  };
  const confirmReplaceTeams = () => {
    setShowReplaceConfirm(false);
    void save(onReplaceTeams);
  };

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/78">
      {showReplaceConfirm && (
        <ConfirmModal
          title="Replace shared slate?"
          message={buildReplaceSlateConfirmation(targetSlateLabel)}
          confirmLabel="Replace slate"
          isDanger
          onConfirm={confirmReplaceTeams}
          onCancel={() => setShowReplaceConfirm(false)}
        />
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet size={20} className="text-fairway-700" />
          <h2 className="text-lg font-black">Upload weekly lineups</h2>
        </div>
        {importResult && (
          <button type="button" onClick={clearImport} disabled={saving} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]" title="Cancel import">
            <X size={18} />
          </button>
        )}
      </div>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-6 text-center hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]">
        <Upload size={24} className="text-slate-500" />
        <span className="mt-2 font-semibold">{fileName ?? 'Choose DraftKings .xlsx workbook'}</span>
        <span className="mt-1 text-sm text-slate-500 dark:text-slate-400">First worksheet only, one lineup per row, six golfers per lineup.</span>
        <input ref={fileInputRef} type="file" accept=".xlsx" onChange={handleFileChange} disabled={saving || !canImport} className="sr-only" />
      </label>

      {!canImport && disabledReason && <p className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">{disabledReason}</p>}
      {saving && <p role="status">Saving lineups…</p>}
      {error && <p className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}

      {importResult && (
        <div className="mt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {validCount} valid lineup{validCount === 1 ? '' : 's'} ready from {importResult.rows.length} preview row{importResult.rows.length === 1 ? '' : 's'}.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Sheet 2: {sheet2Result?.exposures.length ?? 0} exposure row{sheet2Result?.exposures.length === 1 ? '' : 's'} /{' '}
              {sheet2Result?.outrightPositions.length ?? 0} outright stake row{sheet2Result?.outrightPositions.length === 1 ? '' : 's'}.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={appendTeams}
                disabled={saving || validCount === 0 || !canImport}
                className="rounded-full bg-gradient-to-r from-emerald-500 to-blue-600 px-4 py-2 text-sm font-black text-white shadow-glow disabled:cursor-not-allowed disabled:from-stone-300 disabled:to-stone-300"
              >
                Import lineups
              </button>
              <button
                type="button"
                onClick={replaceTeams}
                disabled={saving || validCount === 0 || !canImport}
                className="rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-sm font-black hover:bg-white disabled:cursor-not-allowed disabled:text-slate-400 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
              >
                Replace current slate
              </button>
              <button type="button" onClick={clearImport} disabled={saving} className="rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-sm font-black hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]">
                Cancel
              </button>
            </div>
          </div>
          {sheet2Result && sheet2Result.warnings.length > 0 && (
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              {sheet2Result.warnings.map((warning) => warning.message).join(' ')}
            </p>
          )}

          <div className="mt-4 max-h-96 overflow-auto rounded-2xl border border-slate-200 dark:border-white/10">
            <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left text-sm">
              <thead className="sticky top-0 bg-slate-100 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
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
                  <tr key={row.sourceRowNumber} className={row.isValid ? 'bg-white dark:bg-slate-900' : 'bg-amber-50 dark:bg-amber-950/20'}>
                    <td className="border-b border-slate-100 px-3 py-2 font-semibold dark:border-white/10">{row.isValid ? 'Valid' : 'Skipped'}</td>
                    <td className="border-b border-slate-100 px-3 py-2 dark:border-white/10">{row.lineupName ?? '-'}</td>
                    <td className="border-b border-slate-100 px-3 py-2 dark:border-white/10">{row.sourceRowNumber}</td>
                    <td className="border-b border-slate-100 px-3 py-2 dark:border-white/10">
                      {row.golfers.filter(Boolean).length > 0 ? row.golfers.filter(Boolean).join(', ') : '-'}
                    </td>
                    <td className="border-b border-slate-100 px-3 py-2 text-slate-600 dark:border-white/10 dark:text-slate-400">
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
