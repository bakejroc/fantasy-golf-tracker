import type { DataSourceName, FantasyTeam, Player } from '../data/types';

export type MatchType = 'id' | 'source-id' | 'name' | 'alias' | 'unmatched';

export interface RosterMatch {
  rosterId: string;
  displayName: string;
  player?: Player;
  matchType: MatchType;
}

const DEFAULT_ALIASES: Record<string, string[]> = {
  'scottie-scheffler': ['scottie scheffler'],
  'rory-mcilroy': ['rory mcilroy', 'rory mc ilroy'],
  'rory-mc-ilroy': ['rory mcilroy'],
  'xander-schauffele': ['xander schauffele'],
  'collin-morikawa': ['collin morikawa'],
  'ludvig-aberg': ['ludvig aberg'],
  'hideki-matsuyama': ['hideki matsuyama'],
  'justin-thomas': ['justin thomas'],
  'viktor-hovland': ['viktor hovland'],
  'tommy-fleetwood': ['tommy fleetwood'],
  'sahith-theegala': ['sahith theegala'],
};

export const normalizePlayerName = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

export const slugifyName = (value: string): string => normalizePlayerName(value).replace(/\s+/g, '-');

export const displayRosterName = (rosterId: string): string =>
  normalizePlayerName(rosterId)
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const buildIndexes = (players: Player[]) => {
  const byId = new Map(players.map((player) => [player.id, player]));
  const byName = new Map<string, Player>();
  const bySourceId = new Map<string, Player>();

  players.forEach((player) => {
    byName.set(normalizePlayerName(player.name), player);
    byName.set(slugifyName(player.name), player);
    player.aliases?.forEach((alias) => byName.set(normalizePlayerName(alias), player));
    Object.values(player.sourceIds ?? {}).forEach((sourceId) => {
      if (sourceId) bySourceId.set(sourceId, player);
    });
  });

  return { byId, byName, bySourceId };
};

export const matchRosterIdToPlayer = (
  rosterId: string,
  players: Player[],
  sourceName?: DataSourceName,
  aliases: Record<string, string[]> = DEFAULT_ALIASES,
): RosterMatch => {
  const { byId, byName, bySourceId } = buildIndexes(players);
  const displayName = displayRosterName(rosterId);

  const exact = byId.get(rosterId);
  if (exact) return { rosterId, displayName, player: exact, matchType: 'id' };

  const sourceId = sourceName ? rosterId.replace(`${sourceName}:`, '') : rosterId;
  const sourceMatch = bySourceId.get(sourceId);
  if (sourceMatch) return { rosterId, displayName, player: sourceMatch, matchType: 'source-id' };

  const nameMatch = byName.get(normalizePlayerName(rosterId)) ?? byName.get(slugifyName(rosterId));
  if (nameMatch) return { rosterId, displayName, player: nameMatch, matchType: 'name' };

  for (const alias of aliases[rosterId] ?? []) {
    const aliasMatch = byName.get(normalizePlayerName(alias)) ?? byName.get(slugifyName(alias));
    if (aliasMatch) return { rosterId, displayName, player: aliasMatch, matchType: 'alias' };
  }

  return { rosterId, displayName, matchType: 'unmatched' };
};

export const matchTeamRoster = (team: FantasyTeam, players: Player[], sourceName?: DataSourceName): RosterMatch[] =>
  team.golferIds.map((rosterId) => matchRosterIdToPlayer(rosterId, players, sourceName));

export const getMatchedGolferIds = (matches: RosterMatch[]): string[] =>
  matches.map((match) => match.player?.id).filter((id): id is string => Boolean(id));

export const getUnmatchedRosterIds = (matches: RosterMatch[]): string[] =>
  matches.filter((match) => !match.player).map((match) => match.rosterId);
