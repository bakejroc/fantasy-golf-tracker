import { afterEach, describe, expect, it, vi } from 'vitest';
import { espnSource } from './espnSource';

const past = { id: 'previous-year-event', label: 'Previous season', startDate: '2026-11-19T05:00Z', endDate: '2026-11-22T23:00Z' };
const opener = { id: '401916371', label: 'The American Express', startDate: '2027-01-21T08:00Z', endDate: '2027-01-24T08:00Z' };
const payload = (calendar: Array<typeof opener>) => ({
  ok: true, json: async () => ({ leagues: [{ calendar }] }),
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('PGA calendar season rollover', () => {
  it('lets an operator open the 2027 event before New Year', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T12:00Z'));
    const fetch = vi.fn(async (url: string) => payload(url.endsWith('2027') ? [opener] : [past]));
    vi.stubGlobal('fetch', fetch);

    const events = await espnSource.fetchCalendar!();
    expect(fetch.mock.calls.map(([url]) => url.split('dates=')[1])).toEqual(['2026', '2027']);
    expect(events).toMatchObject([
      { sourceEventId: past.id, status: 'past' },
      { sourceEventId: opener.id, name: opener.label, status: 'upcoming' },
    ]);
  });

  it('loads the new year on January 1 without leaking old dates', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-01T10:00Z'));
    const fetch = vi.fn(async () => payload([past, opener]));
    vi.stubGlobal('fetch', fetch);

    expect(await espnSource.fetchCalendar!()).toMatchObject([{ sourceEventId: opener.id, status: 'upcoming' }]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('dates=2027'), expect.objectContaining({signal: expect.anything()}));
  });

  it('keeps the working season if ESPN and the proxy cannot load the other year', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T12:00Z'));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.endsWith('2026')) throw new Error('feed unavailable');
      return payload([opener]);
    }));

    expect(await espnSource.fetchCalendar!()).toMatchObject([{ sourceEventId: opener.id }]);
  });
});
