import { describe, expect, it } from 'vitest';
import type { Player } from '../data/types';
import { getPlacementPoints, scorePlayerDraftKings } from './draftKings';

const basePlayer = (overrides: Partial<Player>): Player => ({
  id: 'test-player',
  name: 'Test Player',
  country: 'USA',
  position: 1,
  scoreToPar: -12,
  thru: 'F',
  status: 'active',
  rounds: [],
  ...overrides,
});

describe('DraftKings golf scoring', () => {
  it('scores every hole outcome safely', () => {
    const player = basePlayer({
      position: undefined,
      rounds: [
        {
          round: 1,
          holes: [
            { round: 1, hole: 1, par: 5, strokes: 2 },
            { round: 1, hole: 2, par: 5, strokes: 3 },
            { round: 1, hole: 3, par: 4, strokes: 3 },
            { round: 1, hole: 4, par: 4, strokes: 4 },
            { round: 1, hole: 5, par: 4, strokes: 5 },
            { round: 1, hole: 6, par: 4, strokes: 6 },
            { round: 1, hole: 7, par: 4 },
          ],
        },
      ],
    });

    expect(scorePlayerDraftKings(player).holePoints).toBe(23);
  });

  it('awards placement points by finishing position bands', () => {
    expect(getPlacementPoints(1)).toBe(30);
    expect(getPlacementPoints(10)).toBe(7);
    expect(getPlacementPoints(15)).toBe(6);
    expect(getPlacementPoints(24)).toBe(4);
    expect(getPlacementPoints(40)).toBe(2);
    expect(getPlacementPoints(50)).toBe(1);
    expect(getPlacementPoints(51)).toBe(0);
    expect(getPlacementPoints(undefined)).toBe(0);
  });

  it('awards streak, bogey-free, all-rounds-under-70, and ace bonuses', () => {
    const birdieRunRound = {
      round: 1,
      totalStrokes: 66,
      holes: [
        { round: 1, hole: 1, par: 4, strokes: 3 },
        { round: 1, hole: 2, par: 4, strokes: 3 },
        { round: 1, hole: 3, par: 4, strokes: 3, isHoleInOne: true },
        ...Array.from({ length: 15 }, (_, index) => ({
          round: 1,
          hole: index + 4,
          par: 4,
          strokes: 4,
        })),
      ],
    };

    const player = basePlayer({
      rounds: [
        birdieRunRound,
        { ...birdieRunRound, round: 2, totalStrokes: 68, holes: birdieRunRound.holes.map((hole) => ({ ...hole, round: 2, isHoleInOne: false })) },
        { ...birdieRunRound, round: 3, totalStrokes: 69, holes: birdieRunRound.holes.map((hole) => ({ ...hole, round: 3, isHoleInOne: false })) },
        { ...birdieRunRound, round: 4, totalStrokes: 67, holes: birdieRunRound.holes.map((hole) => ({ ...hole, round: 4, isHoleInOne: false })) },
      ],
    });

    const score = scorePlayerDraftKings(player);

    expect(score.streakBonus).toBe(12);
    expect(score.bogeyFreeBonus).toBe(12);
    expect(score.allRoundsUnder70Bonus).toBe(5);
    expect(score.holeInOneBonus).toBe(5);
  });

  it('awards at most one streak per round and resets across gaps and rounds', () => {
    const makeRound = (round: number, strokes: Array<number | undefined>) => ({
      round,
      holes: strokes.map((value, index) => ({ round, hole: index + 1, par: 4, strokes: value })),
    });
    const first = makeRound(1, [3, 3, 3, 4, 3, 3, 3]);
    const gap = makeRound(2, [3, 3, undefined, 3, 3]);
    const third = makeRound(3, [3, 2, 3, 3]);

    expect(scorePlayerDraftKings(basePlayer({ rounds: [first] })).streakBonus).toBe(3);
    expect(scorePlayerDraftKings(basePlayer({ rounds: [gap] })).streakBonus).toBe(0);
    expect(scorePlayerDraftKings(basePlayer({ rounds: [first, gap, third] })).streakBonus).toBe(6);
  });

  it('does not award placement points to withdrawn players', () => {
    const player = basePlayer({ status: 'withdrawn', position: 1 });

    expect(scorePlayerDraftKings(player).placementPoints).toBe(0);
  });

  it('scores scheduled players as zero before they start', () => {
    const player = basePlayer({ status: 'scheduled', position: 1, rounds: [] });
    const score = scorePlayerDraftKings(player, 'scheduled');

    expect(score.total).toBe(0);
    expect(score.placementPoints).toBe(0);
    expect(score.placementPointsStatus).toBe('none');
  });

  it('marks live placement points as projected and completed placement points as final', () => {
    const player = basePlayer({ status: 'active', position: 1 });

    expect(scorePlayerDraftKings(player, 'live').placementPointsStatus).toBe('projected');
    expect(scorePlayerDraftKings(player, 'complete').placementPointsStatus).toBe('final');
  });
});
