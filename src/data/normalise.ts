import type { Player, RawTournamentSource, Tournament } from './types';
import { mockTournament } from './mockTournament';
import { normalizeEspnScoreboard } from './espnAdapter';
import type { EspnScoreboardResponse } from './espnTypes';

const asNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return undefined;
};

const asStatus = (value: unknown): Player['status'] => {
  if (
    value === 'scheduled' ||
    value === 'round-complete' ||
    value === 'made-cut' ||
    value === 'missed-cut' ||
    value === 'withdrawn' ||
    value === 'active'
  )
    return value;
  return 'active';
};

export const normaliseMockTournament = (source: RawTournamentSource): Tournament => {
  if (source.source !== 'mock') {
    throw new Error(`normaliseMockTournament received ${source.source}`);
  }

  const data = source.payload as Tournament;
  return {
    ...data,
    updatedAt: source.fetchedAt,
    players: data.players.map((player) => ({
      ...player,
      position: asNumber(player.position),
      scoreToPar: asNumber(player.scoreToPar),
      status: asStatus(player.status),
      rounds: player.rounds ?? [],
    })),
  };
};

export const normalisePgaTourTournament = (_source: RawTournamentSource): Tournament => {
  return {
    ...mockTournament,
    id: 'pga-tour-reference',
    updatedAt: new Date().toISOString(),
  };
};

export const normaliseEspnTournament = (_source: RawTournamentSource): Tournament => {
  return normalizeEspnScoreboard(_source.payload as EspnScoreboardResponse, _source.fetchedAt);
};
