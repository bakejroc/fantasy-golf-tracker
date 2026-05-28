import type { OutrightPosition, SlateExposure } from '../data/types';
import { normalizePlayerName } from '../utils/playerMatching';
import type { ImportWarning, RawWorkbookRow } from './lineupImport';

type HeaderKey = 'player' | 'ourExposure' | 'fieldExposure' | 'overUnder' | 'wave' | 'madeCutNote' | 'priceTaken' | 'backStake' | 'grossReturn';

export interface Sheet2ImportResult {
  exposures: SlateExposure[];
  outrightPositions: OutrightPosition[];
  warnings: ImportWarning[];
}

const HEADER_ALIASES: Record<HeaderKey, string[]> = {
  player: ['player', 'golfer', 'name'],
  ourExposure: ['exposure', 'exposurepct', 'exposurepercent', 'our exposure', 'our exp'],
  fieldExposure: ['proj own', 'proj ownership', 'projected ownership', 'field own', 'field exposure', 'field exp'],
  overUnder: ['over under', 'overunder', 'ou', 'o u', 'leverage'],
  wave: ['wave', 'tee wave'],
  madeCutNote: ['made cut', 'cut', 'made cut note'],
  priceTaken: ['exc price', 'price', 'odds', 'price taken'],
  backStake: ['stake', 'back stake'],
  grossReturn: ['to win', 'return', 'gross return', 'gross win'],
};

const normalizeHeader = (value: unknown): string =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[%?]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const compactHeader = (value: string): string => value.replace(/\s+/g, '');

const cellToText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  return String(value).trim();
};

const cellToNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return undefined;
  const cleaned = value.trim().replace('%', '').replace(',', '');
  if (!cleaned) return undefined;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return undefined;
  return value.includes('%') ? parsed / 100 : parsed;
};

const toPercent = (value: unknown): number | undefined => {
  const parsed = cellToNumber(value);
  if (parsed === undefined) return undefined;
  return Math.round((parsed > 1 ? parsed : parsed * 100) * 10) / 10;
};

const findHeaderIndex = (headers: RawWorkbookRow, key: HeaderKey): number | undefined => {
  const normalizedHeaders = headers.map((header) => normalizeHeader(header));
  const aliases = HEADER_ALIASES[key].map(normalizeHeader);
  const index = normalizedHeaders.findIndex((header) =>
    aliases.some((alias) => header === alias || compactHeader(header) === compactHeader(alias)),
  );
  return index >= 0 ? index : undefined;
};

export const parseExposureSheetRows = (rawRows: RawWorkbookRow[]): Sheet2ImportResult => {
  const headerRowIndex = rawRows.findIndex((row) => findHeaderIndex(row, 'player') !== undefined);
  if (headerRowIndex < 0) {
    return {
      exposures: [],
      outrightPositions: [],
      warnings: [{ code: 'missing-column', message: 'Exposure sheet did not include a Player header.' }],
    };
  }

  const headers = rawRows[headerRowIndex];
  const columns = {
    player: findHeaderIndex(headers, 'player'),
    ourExposure: findHeaderIndex(headers, 'ourExposure'),
    fieldExposure: findHeaderIndex(headers, 'fieldExposure'),
    overUnder: findHeaderIndex(headers, 'overUnder'),
    wave: findHeaderIndex(headers, 'wave'),
    madeCutNote: findHeaderIndex(headers, 'madeCutNote'),
    priceTaken: findHeaderIndex(headers, 'priceTaken'),
    backStake: findHeaderIndex(headers, 'backStake'),
    grossReturn: findHeaderIndex(headers, 'grossReturn'),
  };
  const warnings: ImportWarning[] = [];

  if (columns.fieldExposure === undefined) warnings.push({ code: 'missing-column', message: 'Field ownership column not found.' });
  if (columns.overUnder === undefined) warnings.push({ code: 'missing-column', message: 'Over/Under column not found.' });
  if (columns.backStake === undefined || columns.priceTaken === undefined) {
    warnings.push({ code: 'missing-column', message: 'Outright stake or price column not found.' });
  }

  const exposureRows: SlateExposure[] = [];
  const outrightCandidates: Array<Omit<OutrightPosition, 'netResult'>> = [];

  for (let rowIndex = headerRowIndex + 1; rowIndex < rawRows.length; rowIndex += 1) {
    const row = rawRows[rowIndex];
    const sourceRowNumber = rowIndex + 1;
    const playerName = cellToText(columns.player === undefined ? undefined : row[columns.player]);
    if (!playerName) continue;

    const exposure: SlateExposure = {
      playerName,
      playerKey: normalizePlayerName(playerName),
      ourExposure: columns.ourExposure === undefined ? undefined : toPercent(row[columns.ourExposure]),
      fieldExposure: columns.fieldExposure === undefined ? undefined : toPercent(row[columns.fieldExposure]),
      overUnder: columns.overUnder === undefined ? undefined : toPercent(row[columns.overUnder]),
      wave: columns.wave === undefined ? undefined : cellToText(row[columns.wave]) || undefined,
      madeCutNote: columns.madeCutNote === undefined ? undefined : cellToText(row[columns.madeCutNote]) || undefined,
      sourceRowNumber,
    };
    exposureRows.push(exposure);

    const backStake = columns.backStake === undefined ? undefined : cellToNumber(row[columns.backStake]);
    if (backStake === undefined || backStake <= 0) continue;

    const priceTaken = columns.priceTaken === undefined ? undefined : cellToNumber(row[columns.priceTaken]);
    const sheetGrossReturn = columns.grossReturn === undefined ? undefined : cellToNumber(row[columns.grossReturn]);
    const grossReturn = sheetGrossReturn ?? (priceTaken === undefined ? undefined : priceTaken * backStake);
    if (priceTaken === undefined || grossReturn === undefined) continue;

    outrightCandidates.push({
      playerName,
      backStake,
      priceTaken,
      grossReturn,
      sourceRowNumber,
    });
  }

  const totalStaked = outrightCandidates.reduce((total, position) => total + position.backStake, 0);
  const outrightPositions = outrightCandidates.map((position) => ({
    ...position,
    netResult: Math.round((position.grossReturn - totalStaked) * 100) / 100,
  }));

  return {
    exposures: exposureRows,
    outrightPositions,
    warnings,
  };
};
