import type { FantasyTeam } from '../data/types';
import { normalizePlayerName } from '../utils/playerMatching';

export type ImportWarningCode = 'header-row' | 'empty-row' | 'missing-golfers' | 'extra-golfers' | 'missing-column' | 'duplicate-golfer';

export interface ImportWarning {
  code: ImportWarningCode;
  message: string;
}

export interface ImportedLineup {
  name: string;
  sourceRowNumber: number;
  golfers: string[];
}

export interface ImportPreviewRow {
  sourceRowNumber: number;
  lineupName?: string;
  golfers: string[];
  warnings: ImportWarning[];
  isValid: boolean;
}

export interface ImportResult {
  rows: ImportPreviewRow[];
  validLineups: ImportedLineup[];
}

type RawCell = string | number | boolean | Date | null | undefined;
export type RawWorkbookRow = RawCell[];

const LINEUP_SIZE = 6;

const cellToName = (cell: RawCell): string => {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) return '';
  return String(cell).trim();
};

const looksLikeGolferHeader = (cells: string[]): boolean =>
  cells.length === LINEUP_SIZE && cells.every((cell) => ['g', 'golfer', 'player'].includes(normalizePlayerName(cell)));

export const parseLineupRows = (rawRows: RawWorkbookRow[]): ImportResult => {
  let validCount = 0;
  const rows = rawRows.map((rawRow, index): ImportPreviewRow => {
    const sourceRowNumber = index + 1;
    const firstSix = rawRow.slice(0, LINEUP_SIZE).map((cell) =>
      cellToName(cell).replace(/\s+\(\d+\)$/, '').trim());
    const extraMeaningfulCells = rawRow.slice(LINEUP_SIZE).map(cellToName).filter(Boolean);
    const filledGolfers = firstSix.filter(Boolean);
    const warnings: ImportWarning[] = [];

    if (sourceRowNumber === 1 && looksLikeGolferHeader(firstSix)) {
      warnings.push({ code: 'header-row', message: 'Header row skipped.' });
      return { sourceRowNumber, golfers: firstSix, warnings, isValid: false };
    }

    if (filledGolfers.length === 0 && extraMeaningfulCells.length === 0) {
      warnings.push({ code: 'empty-row', message: 'Blank row skipped.' });
      return { sourceRowNumber, golfers: firstSix, warnings, isValid: false };
    }

    if (filledGolfers.length < LINEUP_SIZE) {
      warnings.push({
        code: 'missing-golfers',
        message: `Expected 6 golfers, found ${filledGolfers.length}.`,
      });
    }

    if (extraMeaningfulCells.length > 0) {
      warnings.push({
        code: 'extra-golfers',
        message: `Ignored ${extraMeaningfulCells.length} extra cell${extraMeaningfulCells.length === 1 ? '' : 's'} after column 6.`,
      });
    }

    if (new Set(filledGolfers.map(normalizePlayerName)).size !== filledGolfers.length) {
      warnings.push({ code: 'duplicate-golfer', message: 'A golfer appears twice. Choose six distinct golfers.' });
    }
    const isValid = warnings.length === 0;
    const lineupName = isValid ? `Lineup ${validCount + 1}` : undefined;
    if (isValid) validCount += 1;

    return {
      sourceRowNumber,
      lineupName,
      golfers: firstSix,
      warnings,
      isValid,
    };
  });

  return {
    rows,
    validLineups: rows
      .filter((row): row is ImportPreviewRow & { lineupName: string } => row.isValid && Boolean(row.lineupName))
      .map((row) => ({
        name: row.lineupName,
        sourceRowNumber: row.sourceRowNumber,
        golfers: row.golfers,
      })),
  };
};

export const importedLineupsToTeams = (lineups: ImportedLineup[], importedAt = new Date().toISOString()): FantasyTeam[] =>
  lineups.map((lineup) => ({
    id: `imported-${lineup.sourceRowNumber}-${crypto.randomUUID()}`,
    name: lineup.name,
    manager: 'Imported slate',
    golferIds: lineup.golfers,
    createdAt: importedAt,
    updatedAt: importedAt,
  }));
