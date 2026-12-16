import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import type { FantasyTeam, Player, OutrightPosition, SlateExposure } from '../data/types';
import { importedLineupsToTeams, parseLineupRows, type ImportResult, type RawWorkbookRow } from '../importing/lineupImport';
import { parseExposureSheetRows, type Sheet2ImportResult } from '../importing/sheet2Import';
import { matchRosterIdToPlayer, normalizePlayerName } from '../utils/playerMatching';
import { ConfirmModal } from './ui/ConfirmModal';

interface LineupImportPanelProps {
  players?: Player[];
  currentTeams?: FantasyTeam[];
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
  players = [],
  currentTeams = [],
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
  const [confirmation, setConfirmation] = useState<'append' | 'replace'>();
  const [includeExtras, setIncludeExtras] = useState(false);
  const [notice, setNotice] = useState('');
  const [reading, setReading] = useState(false);
  const readId = useRef(0);
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const validCount = importResult?.validLineups.length ?? 0;

  const rejected =
    importResult?.rows.filter((row) => row.warnings.some((w) => !['header-row', 'empty-row'].includes(w.code))).length ?? 0;
  const hasExtras = Boolean(sheet2Result?.exposures.length || sheet2Result?.outrightPositions.length);
  const signatures = new Set<string>();
  const unmatched = new Set<string>();
  const signature = (names: string[]) =>
    names
      .map((name) => {
        const player = matchRosterIdToPlayer(name, players).player;
        return player?.id ?? normalizePlayerName(name);
      })
      .sort()
      .join('|');
  for (const team of currentTeams) signatures.add(signature(team.golferIds));
  let repeated = 0;
  let duplicatePlayers = false;
  for (const row of importResult?.validLineups ?? []) {
    const id = signature(row.golfers);
    if (new Set(id.split('|')).size !== row.golfers.length) duplicatePlayers = true;
    if (signatures.has(id)) repeated++;
    signatures.add(id);
    if (players.length)
      for (const name of row.golfers) {
        if (!matchRosterIdToPlayer(name, players).player) unmatched.add(name);
      }
  }
  const clearImport = () => {
    readId.current++;
    setReading(false);
    setConfirmation(undefined);
    setFileName(undefined);
    setImportResult(undefined);
    setSheet2Result(undefined);
    setError(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const request = ++readId.current;
    setReading(false);
    setNotice('');
    setIncludeExtras(false);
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
      setReading(true);
      const rows = await readWorkbookRows(file);
      if (request !== readId.current) return;
      setImportResult(parseLineupRows(rows.lineupRows));
      setSheet2Result(parseExposureSheetRows(rows.exposureRows));
    } catch (caughtError) {
      if (request !== readId.current) return;
      setError(caughtError instanceof Error ? caughtError.message : 'Workbook could not be parsed.');
    } finally {
      if (request === readId.current) setReading(false);
    }
  };

  const buildTeams = (append: boolean) => {
    const lineups = importedLineupsToTeams(importResult?.validLineups ?? []);
    if (!append) return lineups;
    const existing = new Set(currentTeams.map((team) => team.name));
    let number = 1;
    return lineups.map((team) => {
      while (existing.has('Lineup ' + number)) number++;
      return { ...team, name: 'Lineup ' + number++ };
    });
  };
  const buildExtras = (): ImportedSlateExtras => ({
    exposures: includeExtras ? (sheet2Result?.exposures ?? []) : [],
    outrightPositions: includeExtras ? (sheet2Result?.outrightPositions ?? []) : [],
  });

  const save = async (handler: typeof onAppendTeams) => {
    if (duplicatePlayers || !canImport || saveInFlight.current || validCount === 0) return;
    saveInFlight.current = true;
    setSaving(true);
    setError(undefined);
    try {
      if (await handler(buildTeams(handler === onAppendTeams), buildExtras())) {
        setNotice('Saved ' + validCount + (validCount === 1 ? ' lineup to ' : ' lineups to ') + targetSlateLabel + '.');
        clearImport();
      } else setError('Save was not confirmed. Check the slate before retrying.');
    } catch {
      setError('Upload did not complete. Verify the selected slate before retrying.');
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  };

  const appendTeams = () => {
    if (requireReplaceConfirmation || repeated || rejected || unmatched.size || includeExtras) setConfirmation('append');
    else void save(onAppendTeams);
  };
  const replaceTeams = () => {
    if (!canImport || saveInFlight.current) return;
    setConfirmation('replace');
  };
  const confirmReplaceTeams = () => {
    setConfirmation(undefined);
    void save(confirmation === 'replace' ? onReplaceTeams : onAppendTeams);
  };

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/78">
      {confirmation && (
        <ConfirmModal
          title={confirmation === 'replace' ? 'Replace lineups?' : 'Append lineups?'}
          message={[
            targetSlateLabel +
              ' · ' +
              currentTeams.length +
              ' → ' +
              (confirmation === 'replace' ? validCount : currentTeams.length + validCount) +
              ' lineups.',
            includeExtras
              ? 'Replace all exposures and outright positions with Sheet 2.'
              : 'Keep existing exposures and outright positions.',
            rejected ? rejected + ' invalid rows will be skipped.' : '',
            repeated ? repeated + ' repeated lineups detected.' : '',
          ].join(' ')}
          confirmLabel={confirmation === 'replace' ? 'Replace slate' : 'Confirm append'}
          isDanger
          onConfirm={confirmReplaceTeams}
          onCancel={() => setConfirmation(undefined)}
        />
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet size={20} className="text-fairway-700" />
          <h2 className="text-lg font-black">Upload weekly lineups</h2>
        </div>
        {importResult && (
          <button
            type="button"
            onClick={clearImport}
            disabled={saving}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            title="Cancel import"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-6 text-center hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]">
        <Upload size={24} className="text-slate-500" />
        <span className="mt-2 font-semibold">{fileName ?? 'Choose DraftKings .xlsx workbook'}</span>
        <span className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Six different golfers per row on the first sheet. Sheet 2 is optional.
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          onChange={handleFileChange}
          disabled={saving || !canImport}
          className="sr-only"
        />
      </label>

      {!canImport && disabledReason && (
        <p className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          {disabledReason}
        </p>
      )}
      {reading && <p role="status">Reading workbook…</p>}
      {notice && (
        <p role="status" className="mt-3 text-sm font-bold text-emerald-700 dark:text-emerald-300">
          {notice}
        </p>
      )}
      {saving && <p role="status">Saving lineups…</p>}
      {error && (
        <p className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>
      )}

      {importResult && (
        <div className="mt-4">
          <div className="mb-3 grid gap-2 rounded-xl bg-slate-100 p-4 text-sm dark:bg-white/5">
            <strong>{targetSlateLabel}</strong>
            {duplicatePlayers && (
              <p role="alert">Two names in a lineup match the same golfer. Correct the workbook before saving.</p>
            )}
            {rejected > 0 && (
              <p>
                {rejected} invalid {rejected === 1 ? 'row' : 'rows'} will be skipped. Review the warnings below.
              </p>
            )}
            {repeated > 0 && (
              <p>
                {repeated} {repeated === 1 ? 'lineup repeats' : 'lineups repeat'} a saved or uploaded combination. Appending keeps
                duplicates.
              </p>
            )}
            {!players.length && <p>Field pending. Names cannot be checked yet.</p>}
            {unmatched.size > 0 && <p>Unmatched golfers score zero until matched · {[...unmatched].join(', ')}</p>}
            {hasExtras && (
              <label className="flex items-start gap-2 font-semibold">
                <input
                  className="mt-1"
                  type="checkbox"
                  checked={includeExtras}
                  disabled={saving}
                  onChange={(event) => setIncludeExtras(event.target.checked)}
                />
                Replace both exposures and outright positions with Sheet 2, including empty collections
              </label>
            )}
            {!includeExtras && <p>Existing exposures and outright positions will be preserved.</p>}
          </div>
          <div className="flex flex-wrap gap-3 sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {validCount} valid lineup{validCount === 1 ? '' : 's'} ready from {importResult.rows.length} preview row
              {importResult.rows.length === 1 ? '' : 's'}.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Sheet 2: {sheet2Result?.exposures.length ?? 0} exposure row{sheet2Result?.exposures.length === 1 ? '' : 's'} /{' '}
              {sheet2Result?.outrightPositions.length ?? 0} outright stake row
              {sheet2Result?.outrightPositions.length === 1 ? '' : 's'}.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={appendTeams}
                disabled={saving || duplicatePlayers || validCount === 0 || !canImport}
                className="rounded-full bg-gradient-to-r from-emerald-500 to-blue-600 px-4 py-2 text-sm font-black text-white shadow-glow disabled:cursor-not-allowed disabled:from-stone-300 disabled:to-stone-300"
              >
                Append lineups
              </button>
              <button
                type="button"
                onClick={replaceTeams}
                disabled={saving || duplicatePlayers || validCount === 0 || !canImport}
                className="rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-sm font-black hover:bg-white disabled:cursor-not-allowed disabled:text-slate-400 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
              >
                Replace current slate
              </button>
              <button
                type="button"
                onClick={clearImport}
                disabled={saving}
                className="rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-sm font-black hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
              >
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
                  <tr
                    key={row.sourceRowNumber}
                    className={row.isValid ? 'bg-white dark:bg-slate-900' : 'bg-amber-50 dark:bg-amber-950/20'}
                  >
                    <td className="border-b border-slate-100 px-3 py-2 font-semibold dark:border-white/10">
                      {row.isValid ? 'Valid' : 'Skipped'}
                    </td>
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
