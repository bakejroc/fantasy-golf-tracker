import { describe, expect, it } from 'vitest';
import type { Player, TeamSummary } from '../data/types';
import { getExposurePulse, getPlayerExposureRows } from './exposure';

const players: Player[] = [
  {
    id: 'rory-mcilroy',
    name: 'Rory McIlroy',
    country: 'Northern Ireland',
    position: 1,
    scoreToPar: -8,
    thru: 'F',
    status: 'active',
    rounds: [],
  },
  {
    id: 'scottie-scheffler',
    name: 'Scottie Scheffler',
    country: 'USA',
    position: 2,
    scoreToPar: -7,
    thru: 'F',
    status: 'active',
    rounds: [],
  },
  {
    id: 'unowned-player',
    name: 'Unowned Player',
    country: 'USA',
    position: 20,
    scoreToPar: 1,
    thru: 'F',
    status: 'missed-cut',
    rounds: [],
  },
];

const summary = (id: string, golferIds: string[], matchedGolferIds: string[], unmatchedRosterIds: string[] = []): TeamSummary => ({
  team: {
    id,
    name: id,
    manager: 'Manager',
    golferIds,
    createdAt: '2026-05-24T10:00:00.000Z',
    updatedAt: '2026-05-24T10:00:00.000Z',
  },
  matchedGolferIds,
  unmatchedRosterIds,
  totalPoints: 0,
  scheduledCount: 0,
  activeCount: 0,
  madeCutCount: 0,
  missedCutCount: 0,
  withdrawnCount: 0,
});

describe('exposure helpers', () => {
  it('calculates our exposure from matched team rosters', () => {
    const rows = getPlayerExposureRows(players, [
      summary('team-1', ['rory-mcilroy'], ['rory-mcilroy']),
      summary('team-2', ['rory-mcilroy', 'scottie-scheffler'], ['rory-mcilroy', 'scottie-scheffler']),
    ]);

    expect(rows[0].player.id).toBe('rory-mcilroy');
    expect(rows[0].ourExposure).toBe(100);
    expect(rows[1].player.id).toBe('scottie-scheffler');
    expect(rows[1].ourExposure).toBe(50);
  });

  it('leaves field exposure and leverage blank when no field data exists', () => {
    const [row] = getPlayerExposureRows(players, [summary('team-1', ['rory-mcilroy'], ['rory-mcilroy'])]);

    expect(row.fieldExposure).toBeUndefined();
    expect(row.leverage).toBeUndefined();
  });

  it('combines calculated team exposure with imported field exposure and O/U data', () => {
    const [row] = getPlayerExposureRows(
      players,
      [summary('team-1', ['rory-mcilroy'], ['rory-mcilroy'])],
      [
        {
          playerName: 'Rory McIlroy',
          playerKey: 'rory-mcilroy',
          fieldExposure: 28,
          overUnder: 12,
          wave: 'AM/PM',
          madeCutNote: 'Good',
        },
      ],
    );

    expect(row.ourExposure).toBe(100);
    expect(row.fieldExposure).toBe(28);
    expect(row.leverage).toBe(12);
    expect(row.wave).toBe('AM/PM');
    expect(row.madeCutNote).toBe('Good');
  });

  it('shows imported exposure rows for players not used in our fantasy teams', () => {
    const rows = getPlayerExposureRows(players, [], [
      {
        playerName: 'Unowned Player',
        playerKey: 'unowned-player',
        fieldExposure: 9,
        overUnder: -2,
      },
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      player: { id: 'unowned-player' },
      teamCount: 0,
      ourExposure: 0,
      fieldExposure: 9,
      leverage: -2,
    });
  });

  it('excludes unmatched roster entries from player exposure but counts them in the pulse', () => {
    const pulse = getExposurePulse(players, [
      summary('team-1', ['rory-mcilroy', 'Unknown Golfer'], ['rory-mcilroy'], ['Unknown Golfer']),
    ]);
    const rows = getPlayerExposureRows(players, [
      summary('team-1', ['rory-mcilroy', 'Unknown Golfer'], ['rory-mcilroy'], ['Unknown Golfer']),
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0].player.id).toBe('rory-mcilroy');
    expect(pulse.selectionsTracked).toBe(2);
    expect(pulse.matchedSelections).toBe(1);
    expect(pulse.unmatchedSelections).toBe(1);
    expect(pulse.matchedPercent).toBe(50);
  });

  it('counts selections tracked as unique roster entries across teams', () => {
    const pulse = getExposurePulse(players, [
      summary('team-1', ['rory-mcilroy', 'scottie-scheffler'], ['rory-mcilroy', 'scottie-scheffler']),
      summary('team-2', ['rory-mcilroy', 'Unknown Golfer'], ['rory-mcilroy'], ['Unknown Golfer']),
    ]);

    expect(pulse.selectionsTracked).toBe(3);
    expect(pulse.matchedSelections).toBe(2);
    expect(pulse.unmatchedSelections).toBe(1);
    expect(pulse.matchedPercent).toBe(67);
  });
});
