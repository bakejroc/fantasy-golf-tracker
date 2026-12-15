// @vitest-environment jsdom
import type { ComponentProps } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AppShell } from '../components/layout/AppShell';
import type { TeamsPage } from '../components/teams/TeamsPage';
import { espnSource } from '../data/sources/espnSource';
import type { FantasyTeam, Tournament } from '../data/types';
import type { SlateSnapshotState } from '../storage/types';
import App from './App';

let page: ComponentProps<typeof TeamsPage>;
let shell: ComponentProps<typeof AppShell>;
vi.mock('../components/layout/AppShell', () => ({
  AppShell: (props: typeof shell) => { shell = props; return props.children; },
}));
vi.mock('../components/dashboard/DashboardPage', () => ({ DashboardPage: () => null }));
vi.mock('../components/teams/TeamsPage', () => ({
  TeamsPage: (props: typeof page) => { page = props; return null; },
}));
vi.mock('../storage/teamRepository', () => ({ createTeamRepository: () => repo }));

const events = ['A', 'B'].map((id) => ({
  id, source: 'espn' as const, name: id, label: id, sourceEventId: id,
  status: 'upcoming' as const, startsAt: '2027-01-21',
}));
const team = (id: string): FantasyTeam => ({
  id, name: id, manager: 'Test', golferIds: id === 'A' ? ['original'] : [], createdAt: '2027-01-01', updatedAt: '2027-01-01',
});
const empty = { exposures: [], outrightPositions: [] };
const sheet = { exposures: [{ playerName: 'Player', playerKey: 'player' }], outrightPositions: [] };
const repo = {
  status: { isShared: true },
  listSlates: async () => events,
  loadTeams: async (id: string) => [team(id)],
  loadSlateExtras: async () => empty,
  loadAuditLogs: async () => [],
  loadSlateSnapshots: async () => [],
  ensureSlateForCalendarEvent: async (event: typeof events[number]) => event,
  saveTeams: vi.fn(async () => {}),
  recordAuditLog: vi.fn(async () => {}),
  createSlateSnapshot: vi.fn(async () => {}),
  restoreSlateSnapshot: vi.fn(async (): Promise<SlateSnapshotState> => ({ teams: [], extras: empty })),
};

beforeEach(async () => {
  window.localStorage.clear();
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
  const source = espnSource as Required<typeof espnSource>;
  vi.spyOn(source, 'fetchCalendar').mockResolvedValue(events);
  vi.spyOn(espnSource, 'fetchTournament').mockReturnValue(new Promise<Tournament>(() => {}));
  vi.spyOn(source, 'fetchTournamentForCalendarEvent').mockReturnValue(new Promise<Tournament>(() => {}));
  await act(async () => { render(<App sharedRole="editor" />); });
  await act(async () => shell.onTabChange('teams'));
  expect(page.canEditSharedSlate).toBe(true);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps the original write and audit on A while B remains editable after completion', async () => {
  let finish!: () => void;
  repo.saveTeams.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
  await act(async () => {
    void page.onAppendImportedTeams([team('new')], sheet);
    page.onCreateTeam('Concurrent', 'Test');
  });
  expect(repo.saveTeams).toHaveBeenCalledTimes(1);
  expect(repo.saveTeams).toHaveBeenCalledWith([team('A'), team('new')], 'A', sheet);
  expect(repo.recordAuditLog).not.toHaveBeenCalled();
  await act(async () => page.onCalendarEventSelect('B'));
  expect(page.canEditSharedSlate).toBe(false);
  await act(async () => finish());
  expect(page.selectedSlate?.id).toBe('B');
  expect(page.teams).toEqual([team('B')]);
  expect(page.exposureCount).toBe(0);
  expect(page.canEditSharedSlate).toBe(true);
  expect(repo.recordAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: 'workbook_append' }), 'A');
  await act(async () => page.onUpdateTeam('B', 'Edited', 'Test'));
  expect(repo.saveTeams).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'B', name: 'Edited' })], 'B', undefined);
});

it.each(['create', 'update', 'delete', 'add', 'remove'])('does not publish or audit a failed manual %s', async (action) => {
  repo.saveTeams.mockRejectedValueOnce(new Error('Save failed'));
  await act(async () => {
    if (action === 'create') page.onCreateTeam('New', 'Test');
    if (action === 'update') page.onUpdateTeam('A', 'Edited', 'Test');
    if (action === 'delete') page.onDeleteTeam('A');
    if (action === 'add') page.onAddGolfer('A', 'player');
    if (action === 'remove') page.onRemoveGolfer('A', 'original');
  });
  expect(repo.saveTeams).toHaveBeenCalledTimes(1);
  expect(page.teams).toEqual([team('A')]);
  expect(repo.recordAuditLog).not.toHaveBeenCalled();
  expect(page.storageStatus.error).toMatch(/reload/i);
  expect(page.canEditSharedSlate).toBe(false);
});

it('preserves Sheet 2 on a lineup-only replacement and reports audit failure separately', async () => {
  repo.recordAuditLog.mockRejectedValueOnce(new Error('Audit unavailable'));
  await act(async () => { expect(await page.onReplaceImportedTeams([team('new')], empty)).toBe(true); });
  expect(repo.createSlateSnapshot).toHaveBeenCalledOnce();
  expect(repo.saveTeams).toHaveBeenCalledWith([team('new')], 'A', undefined);
  expect(page.teams).toEqual([team('new')]);
  expect(page.storageStatus.error).toMatch(/changes saved.*audit/i);
});

it('ignores a late snapshot restore after switching tournaments', async () => {
  let finish!: (value: SlateSnapshotState) => void;
  repo.restoreSlateSnapshot.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  await act(async () => { void page.onRestoreSnapshot('old'); });
  await act(async () => page.onCalendarEventSelect('B'));
  await act(async () => finish({ teams: [team('old')], extras: sheet }));
  expect(page.teams).toEqual([team('B')]);
  expect(page.exposureCount).toBe(0);
  expect(repo.recordAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: 'snapshot_restore' }), 'A');
});

it('reports a late failure against its source without disabling the new slate', async () => {
  let fail!: (reason: Error) => void;
  repo.saveTeams.mockReturnValueOnce(new Promise<void>((_, reject) => { fail = reject; }));
  await act(async () => { void page.onAppendImportedTeams([team('new')], sheet); });
  await act(async () => page.onCalendarEventSelect('B'));
  await act(async () => fail(new Error('Rejected')));
  expect(screen.getByRole('alert').textContent).toContain('for A.');
  expect(page.teams).toEqual([team('B')]);
  expect(page.canEditSharedSlate).toBe(true);
  expect(repo.recordAuditLog).not.toHaveBeenCalled();
});

it('stops a replacement when the pre-save snapshot fails', async () => {
  repo.createSlateSnapshot.mockRejectedValueOnce(new Error('Snapshot failed'));
  await act(async () => { expect(await page.onReplaceImportedTeams([team('new')], sheet)).toBe(false); });
  expect(repo.saveTeams).not.toHaveBeenCalled();
  expect(repo.recordAuditLog).not.toHaveBeenCalled();
  expect(page.teams).toEqual([team('A')]);
});
