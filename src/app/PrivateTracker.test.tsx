import { act, cleanup, render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PrivateTracker from './PrivateTracker';

const f = vi.hoisted(() => ({
  callback: undefined as undefined | ((event: string, session: unknown) => void),
  client: {
    auth: {
      onAuthStateChange: vi.fn(),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  },
}));
vi.mock('../storage/supabaseClient', () => ({
  hasSupabaseConfig: true,
  createSupabaseBrowserClient: () => f.client,
}));
vi.mock('./App', () => ({
  default: ({ sharedRole }: { sharedRole: string }) => <p>Mounted {sharedRole} tracker</p>,
}));
function session(role?: string) {
  return { user: { id: 'fixture', app_metadata: role ? { fantasy_golf_role: role } : {} } };
}
beforeEach(() => {
  vi.clearAllMocks();
  f.client.auth.onAuthStateChange.mockImplementation((cb) => {
    f.callback = cb;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  f.client.auth.signInWithPassword.mockResolvedValue({ error: null });
});
afterEach(cleanup);

describe('private tracker launch gate', () => {
  it('only mounts shared data after a trusted tracker role exists', () => {
    render(<PrivateTracker />);
    expect(screen.getByRole('status').textContent).toContain('Checking');
    act(() => f.callback?.('INITIAL_SESSION', null));
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
    expect(screen.queryByText(/Mounted.*tracker/)).toBeNull();
    act(() => f.callback?.('SIGNED_IN', session()));
    expect(screen.getByText(/has not been granted/)).toBeTruthy();
    expect(screen.queryByText(/Mounted.*tracker/)).toBeNull();
    act(() => f.callback?.('SIGNED_IN', session('viewer')));
    expect(screen.getByText('Mounted viewer tracker')).toBeTruthy();
    act(() => f.callback?.('SIGNED_OUT', null));
    expect(screen.queryByText('Mounted viewer tracker')).toBeNull();
  });
  it('uses the owner-provided account to sign in, without a public signup flow', async () => {
    render(<PrivateTracker />);
    act(() => f.callback?.('INITIAL_SESSION', null));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'tester@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'synthetic-only-password' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Sign in' })); });
    expect(f.client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'tester@example.test', password: 'synthetic-only-password',
    });
    expect(screen.queryByRole('button', { name: /sign up/i })).toBeNull();
  });
});
