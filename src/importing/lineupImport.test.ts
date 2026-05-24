import { describe, expect, it } from 'vitest';
import type { Player } from '../data/types';
import { matchTeamRoster } from '../utils/playerMatching';
import { importedLineupsToTeams, parseLineupRows } from './lineupImport';

describe('lineup workbook import parsing', () => {
  it('parses valid rows into six-golfer lineups and skips a generic header', () => {
    const result = parseLineupRows([
      ['G', 'G', 'G', 'G', 'G', 'G'],
      ['Matt Fitzpatrick ', 'Collin Morikawa ', 'Si Woo Kim ', 'Alex Noren ', 'Sam Stevens ', 'Corey Conners '],
    ]);

    expect(result.rows[0].warnings[0].code).toBe('header-row');
    expect(result.validLineups).toEqual([
      {
        name: 'Lineup 1',
        sourceRowNumber: 2,
        golfers: ['Matt Fitzpatrick', 'Collin Morikawa', 'Si Woo Kim', 'Alex Noren', 'Sam Stevens', 'Corey Conners'],
      },
    ]);
  });

  it('handles empty rows as skipped preview rows', () => {
    const result = parseLineupRows([[null, '', undefined, '', null, '']]);

    expect(result.validLineups).toHaveLength(0);
    expect(result.rows[0].isValid).toBe(false);
    expect(result.rows[0].warnings[0].code).toBe('empty-row');
  });

  it('warns on malformed rows and excludes them from import', () => {
    const result = parseLineupRows([
      ['Rory McIlroy', 'Scottie Scheffler'],
      ['Rory McIlroy', 'Scottie Scheffler', 'Si Woo Kim', 'Alex Noren', 'Sam Stevens', 'Corey Conners', 'Extra Golfer'],
    ]);

    expect(result.validLineups).toHaveLength(0);
    expect(result.rows[0].warnings[0].code).toBe('missing-golfers');
    expect(result.rows[1].warnings[0].code).toBe('extra-golfers');
  });

  it('converts valid imported lineups into fantasy teams', () => {
    const result = parseLineupRows([
      ['Rory McIlroy', 'Scottie Scheffler', 'Si Woo Kim', 'Alex Noren', 'Sam Stevens', 'Corey Conners'],
    ]);
    const [team] = importedLineupsToTeams(result.validLineups, '2026-05-24T12:00:00.000Z');

    expect(team.name).toBe('Lineup 1');
    expect(team.manager).toBe('Imported slate');
    expect(team.golferIds).toEqual(['Rory McIlroy', 'Scottie Scheffler', 'Si Woo Kim', 'Alex Noren', 'Sam Stevens', 'Corey Conners']);
  });

  it('lets imported golfer names flow through existing normalized-name matching', () => {
    const result = parseLineupRows([
      ['Rory McIlroy', 'Scottie Scheffler', 'Si Woo Kim', 'Alex Noren', 'Sam Stevens', 'Corey Conners'],
    ]);
    const [team] = importedLineupsToTeams(result.validLineups);
    const players: Player[] = [
      {
        id: 'rory-mcilroy',
        name: 'Rory McIlroy',
        country: 'Northern Ireland',
        thru: 'F',
        status: 'active',
        rounds: [],
      },
    ];

    const [match] = matchTeamRoster(team, players, 'espn');

    expect(match.matchType).toBe('name');
    expect(match.player?.id).toBe('rory-mcilroy');
  });
});
