import { describe, expect, it } from 'vitest';
import { parseExposureSheetRows } from './sheet2Import';

describe('Sheet 2 exposure import', () => {
  it('parses exposure rows, Excel percentages, wave notes, and cut notes', () => {
    const result = parseExposureSheetRows([
      ['Player', 'Exposure%', 'Proj Own%', 'Over/Under%', 'Wave?', 'Made Cut?', '', '', 'EXC Price', 'Stake', 'To Win'],
      ['Scottie Scheffler', 0.65, 0.51, 0.14, 'AM/PM', 'None', '', '', 3, 0, 0],
      ['Rory McIlroy', '40%', '30%', '10%', 'PM/AM', 'Lean yes', '', '', 12, 5, 60],
    ]);

    expect(result.exposures).toMatchObject([
      {
        playerName: 'Scottie Scheffler',
        playerKey: 'scottie scheffler',
        ourExposure: 65,
        fieldExposure: 51,
        overUnder: 14,
        wave: 'AM/PM',
        madeCutNote: 'None',
        sourceRowNumber: 2,
      },
      {
        playerName: 'Rory McIlroy',
        playerKey: 'rory mcilroy',
        ourExposure: 40,
        fieldExposure: 30,
        overUnder: 10,
      },
    ]);
  });

  it('accepts common header aliases and skips footer rows without a player name', () => {
    const result = parseExposureSheetRows([
      ['Golfer', 'Our Exp', 'Field Exp', 'O/U', 'Tee Wave', 'Cut', 'Price Taken', 'Back Stake', 'Gross Return'],
      ['Tom Kim', 0.25, 0.18, 0.07, 'AM/PM', 'Good', 40, 2, 80],
      ['', '', '', '', '', '', '', 2, 80],
    ]);

    expect(result.warnings).toEqual([]);
    expect(result.exposures).toHaveLength(1);
    expect(result.exposures[0]).toMatchObject({
      playerName: 'Tom Kim',
      ourExposure: 25,
      fieldExposure: 18,
      overUnder: 7,
    });
  });

  it('imports outright stake rows only when stake is greater than zero and nets against total stake', () => {
    const result = parseExposureSheetRows([
      ['Player', 'Exposure%', 'Proj Own%', 'Over/Under%', 'EXC Price', 'Stake', 'To Win'],
      ['Scottie Scheffler', 0.65, 0.51, 0.14, 3, 0, 0],
      ['Rory McIlroy', 0.4, 0.3, 0.1, 12, 5, 60],
      ['Tom Kim', 0.2, 0.18, 0.02, 45, 2, 90],
    ]);

    expect(result.outrightPositions).toMatchObject([
      {
        playerName: 'Rory McIlroy',
        backStake: 5,
        priceTaken: 12,
        grossReturn: 60,
        netResult: 53,
      },
      {
        playerName: 'Tom Kim',
        backStake: 2,
        priceTaken: 45,
        grossReturn: 90,
        netResult: 83,
      },
    ]);
  });

  it('falls back to price times stake when gross return is missing', () => {
    const result = parseExposureSheetRows([
      ['Player', 'EXC Price', 'Stake'],
      ['Tommy Fleetwood', 24, 3],
    ]);

    expect(result.outrightPositions[0]).toMatchObject({
      playerName: 'Tommy Fleetwood',
      grossReturn: 72,
      netResult: 69,
    });
    expect(result.warnings.map((warning) => warning.code)).toContain('missing-column');
  });
});
