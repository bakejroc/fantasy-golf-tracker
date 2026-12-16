// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { espnSource } from '../data/sources/espnSource';
import { mockSource } from '../data/sources/mockSource';
import type { Tournament, TournamentSource } from '../data/types';
import App from './App';

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const fixture = (name: string): Tournament => ({
  id: name,
  name,
  course: 'Test Course',
  location: 'Test Location',
  currentRound: 1,
  status: 'live',
  startsAt: '2026-05-01T10:00:00Z',
  updatedAt: '2026-05-01T11:00:00Z',
  players: [],
});

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false })),
  );
  vi.spyOn(espnSource as Required<Pick<TournamentSource, 'fetchCalendar'>>, 'fetchCalendar').mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('tournament loading in the dashboard', () => {
  it.each(['resolve', 'reject'] as const)('ignores a previous source request that later %s', async (outcome) => {
    const stale = deferred<Tournament>();
    const current = deferred<Tournament>();
    vi.spyOn(espnSource, 'fetchTournament').mockReturnValue(stale.promise);
    vi.spyOn(mockSource, 'fetchTournament').mockReturnValue(current.promise);

    render(<App />);
    fireEvent.change(screen.getByLabelText('Source mode'), { target: { value: 'mock' } });
    await act(async () => {
      current.resolve(fixture('Selected Mock Event'));
    });
    expect(screen.queryAllByText('Selected Mock Event').length).toBeGreaterThan(0);

    await act(async () => {
      if (outcome === 'resolve') stale.resolve(fixture('Stale ESPN Event'));
      else stale.reject(new Error('Stale ESPN failure'));
    });
    expect(screen.queryAllByText('Selected Mock Event').length).toBeGreaterThan(0);
    expect(screen.queryByText('Stale ESPN Event')).toBeNull();
    expect(screen.queryByText('Stale ESPN failure')).toBeNull();
  });
});

it('retains the last good leaderboard on a failed live refresh, then recovers', async () => {
  vi.useFakeTimers();
  try {
    const fetch = vi
      .spyOn(espnSource, 'fetchTournament')
      .mockResolvedValueOnce({
        ...fixture('Live field'),
        players: [
          {
            id: 'one',
            name: 'Test Golfer',
            country: 'Ireland',
            status: 'active',
            thru: 3,
            rounds: [],
            position: 1,
          },
        ],
      })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(fixture('Updated field'));
    await act(async () => {
      render(<App />);
    });
    expect(screen.getByRole('heading', { name: 'Live field' })).toBeTruthy();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('heading', { name: 'Live field' })).toBeTruthy();
    expect(screen.getByText('Test Golfer')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('last available scores');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });
    expect(screen.getByRole('heading', { name: 'Updated field' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

it('stops polling in a hidden tab and refreshes on return', async () => {
  vi.useFakeTimers();
  try {
    let hidden = true;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    const fetch = vi.spyOn(espnSource, 'fetchTournament').mockResolvedValue(fixture('Live field'));
    await act(async () => {
      render(<App />);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120000);
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    hidden = false;
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
