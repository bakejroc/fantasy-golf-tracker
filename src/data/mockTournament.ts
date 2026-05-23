import type { HoleResult, Player, Tournament } from './types';

const holes = (round: number, pars: number[], strokes: number[], aceHole?: number): HoleResult[] =>
  pars.map((par, index) => ({
    hole: index + 1,
    par,
    strokes: strokes[index],
    round,
    isHoleInOne: aceHole === index + 1,
  }));

const pars = [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];

const player = (
  id: string,
  name: string,
  country: string,
  position: number | undefined,
  scoreToPar: number | undefined,
  thru: number | 'F',
  status: Player['status'],
  rounds: number[][],
  ace?: { round: number; hole: number },
): Player => ({
  id,
  name,
  country,
  position,
  scoreToPar,
  thru,
  status,
  rounds: rounds.map((strokes, index) => {
    const totalStrokes = strokes.reduce((total, value) => total + value, 0);
    const parTotal = pars.reduce((total, value) => total + value, 0);
    return {
      round: index + 1,
      totalStrokes,
      scoreToPar: totalStrokes - parTotal,
      holes: holes(index + 1, pars, strokes, ace?.round === index + 1 ? ace.hole : undefined),
    };
  }),
});

export const mockTournament: Tournament = {
  id: 'memorial-2026',
  name: 'Memorial Syndicate Invitational',
  course: 'Muirfield Village Golf Club',
  location: 'Dublin, Ohio',
  currentRound: 3,
  status: 'live',
  startsAt: '2026-05-21T12:00:00.000Z',
  updatedAt: '2026-05-22T15:30:00.000Z',
  players: [
    player('scottie-scheffler', 'Scottie Scheffler', 'USA', 1, -11, 14, 'active', [
      [4, 4, 3, 3, 4, 3, 4, 3, 4, 4, 3, 3, 4, 4, 3, 3, 5, 4],
      [4, 5, 4, 3, 3, 4, 4, 3, 3, 4, 4, 3, 5, 4, 4, 3, 4, 4],
      [4, 4, 4, 3, 4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    ]),
    player('rory-mcilroy', 'Rory McIlroy', 'NIR', 2, -9, 13, 'active', [
      [4, 4, 4, 2, 4, 4, 4, 3, 3, 4, 4, 3, 4, 4, 4, 3, 4, 4],
      [4, 5, 3, 3, 3, 4, 5, 3, 4, 4, 3, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    ]),
    player('xander-schauffele', 'Xander Schauffele', 'USA', 4, -6, 'F', 'made-cut', [
      [4, 5, 4, 3, 3, 4, 5, 3, 4, 4, 4, 3, 4, 3, 4, 3, 5, 4],
      [4, 4, 4, 3, 4, 4, 4, 3, 4, 3, 4, 3, 5, 4, 4, 3, 5, 3],
      [4, 5, 4, 3, 4, 5, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    ]),
    player('collin-morikawa', 'Collin Morikawa', 'USA', 7, -4, 'F', 'made-cut', [
      [4, 5, 4, 3, 4, 4, 4, 3, 4, 4, 4, 3, 5, 4, 3, 3, 5, 4],
      [4, 5, 4, 3, 4, 4, 5, 3, 4, 3, 4, 3, 5, 4, 4, 3, 4, 4],
      [4, 5, 4, 3, 4, 4, 5, 3, 5, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    ]),
    player('ludvig-aberg', 'Ludvig Aberg', 'SWE', 11, -2, 8, 'active', [
      [4, 5, 4, 3, 4, 3, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 5, 3, 4, 4, 4, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 4, 3, 4, 4, 5, 3, 4],
    ]),
    player('hideki-matsuyama', 'Hideki Matsuyama', 'JPN', 18, 1, 'F', 'made-cut', [
      [4, 5, 4, 3, 5, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 5, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 4, 3, 4, 4, 5, 2, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    ], { round: 3, hole: 8 }),
    player('justin-thomas', 'Justin Thomas', 'USA', 42, 5, 'F', 'missed-cut', [
      [5, 5, 4, 3, 5, 4, 5, 4, 4, 4, 5, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 5, 3, 4, 5, 5, 3, 5, 4, 4, 3, 5, 4, 5, 3, 5, 4],
    ]),
    player('viktor-hovland', 'Viktor Hovland', 'NOR', undefined, 4, 9, 'withdrawn', [
      [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
      [5, 5, 4, 3, 5, 4, 6, 3, 4],
    ]),
    player('tommy-fleetwood', 'Tommy Fleetwood', 'ENG', 24, 2, 'F', 'made-cut', [
      [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
      [4, 4, 4, 3, 4, 4, 5, 3, 4, 4, 3, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 5, 3, 4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    ]),
    player('sahith-theegala', 'Sahith Theegala', 'USA', 31, 3, 'F', 'made-cut', [
      [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 5, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 4, 3, 3, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
      [4, 5, 4, 3, 4, 5, 5, 3, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    ]),
  ],
};
