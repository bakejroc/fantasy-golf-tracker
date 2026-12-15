import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataStatusPanel } from './DataStatusPanel';
import { AppShell } from './layout/AppShell';

afterEach(cleanup);

const shared = { mode: 'supabase', label: 'Shared', detail: 'Shared slate', isShared: true } as const;
const local = { mode: 'localStorage', label: 'Local', detail: 'This browser', isShared: false } as const;
const props = {
  sourceName: 'espn', selectedSource: 'espn', description: 'ESPN',
  onSourceChange: vi.fn(), onSlateChange: vi.fn(), unmatchedRosterNames: [],
  onRefresh: vi.fn(), slateOptions: [], selectedSlateId: 'legacy',
  storageStatus: shared, isLoading: false,
} as const;

describe('fantasy golf data status', () => {
  it('distinguishes loading from unavailable and blocks redundant refresh while loading', () => {
    const { rerender } = render(<DataStatusPanel {...props} unmatchedRosterNames={[]} slateOptions={[]} isLoading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    const refresh = screen.getByRole<HTMLButtonElement>('button', { name: 'Refresh ESPN Live' });
    expect(refresh.disabled).toBe(true);
    fireEvent.click(refresh);
    expect(props.onRefresh).not.toHaveBeenCalled();

    rerender(<DataStatusPanel {...props} unmatchedRosterNames={[]} slateOptions={[]} error="Feed unavailable" />);
    expect(screen.getByRole('status').textContent).toBe('Unavailable');
    expect(refresh.disabled).toBe(false);
    fireEvent.click(refresh);
    expect(props.onRefresh).toHaveBeenCalledTimes(1);
  });

  it('reports the local fallback on every tab without exposing the raw storage error', () => {
    const common = { activeTab: 'teams', onTabChange: vi.fn(), sourceName: 'espn', theme: 'light', onToggleTheme: vi.fn() } as const;
    const { rerender } = render(<AppShell {...common} storageStatus={{ ...local, error: 'raw error' }}>Teams page</AppShell>);
    expect(screen.getByRole('status').textContent).toContain('Shared storage unavailable.');
    expect(screen.getByRole('status').textContent).toContain('won’t sync');
    expect(screen.queryByText('raw error')).toBeNull();
    rerender(<AppShell {...common} activeTab="exposure" storageStatus={local}>Exposure page</AppShell>);
    expect(screen.getByRole('status').textContent).toContain('Local-only slate.');
    rerender(<AppShell {...common} storageStatus={shared}>Teams page</AppShell>);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
