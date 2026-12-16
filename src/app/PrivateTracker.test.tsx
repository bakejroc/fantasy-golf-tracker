import { act, cleanup, render, screen, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PrivateTracker from './PrivateTracker';

const f = vi.hoisted(() => ({
  callback: undefined as undefined | ((event: string, session: unknown) => void),
  client: {
    rpc: vi.fn(),
    auth: {
      onAuthStateChange: vi.fn(),
      signInWithOAuth: vi.fn(),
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
  vi.resetAllMocks();
  window.history.replaceState(null, '', '/');
  f.client.rpc.mockResolvedValue({ data: 'viewer', error: null });
  f.client.auth.onAuthStateChange.mockImplementation((cb) => {
    f.callback = cb;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  f.client.auth.signInWithOAuth.mockResolvedValue({ error: null });
});
afterEach(cleanup);

describe('private tracker launch gate', () => {
  it('only mounts shared data after a trusted tracker role exists', async () => {
    render(<PrivateTracker />);
    expect(screen.getByRole('status').textContent).toContain('Checking');
    act(() => f.callback?.('INITIAL_SESSION', null));
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeTruthy();
    expect(screen.queryByText(/Mounted.*tracker/)).toBeNull();
    act(() => f.callback?.('SIGNED_IN', session()));
    expect(screen.getByText(/has not been granted/)).toBeTruthy();
    expect(screen.queryByText(/Mounted.*tracker/)).toBeNull();
    act(() => f.callback?.('SIGNED_IN', session('viewer')));
    expect(await screen.findByText('Mounted viewer tracker')).toBeTruthy();
    act(() => f.callback?.('SIGNED_OUT', null));
    expect(screen.queryByText('Mounted viewer tracker')).toBeNull();
  });
  it('requests Google sign-in with a same-origin callback and no signup or password form', async () => {
    render(<PrivateTracker />);
    act(() => f.callback?.('INITIAL_SESSION', null));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));
    });
    expect(f.client.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/', queryParams: { prompt: 'select_account' } },
    });
    expect(screen.queryByRole('button', { name: /sign up/i })).toBeNull();
    expect(screen.queryByLabelText('Password')).toBeNull();
  });
  it('permits a retry when OAuth cannot start', async () => {
    f.client.auth.signInWithOAuth.mockResolvedValueOnce({ error: new Error('internal') });
    render(<PrivateTracker />);
    act(() => f.callback?.('INITIAL_SESSION', null));
    fireEvent.click(screen.getByRole('button'));
    expect((await screen.findByRole('alert')).textContent).toContain('unavailable');
    expect(screen.getByRole('button').hasAttribute('disabled')).toBe(false);
  });
  it.each(['?code=stale', '#error=access_denied&error_description=internal', '?error=internal#error=internal'])(
    'clears a failed callback %s',
    (path) => {
      window.history.replaceState(null, '', path);
      render(<PrivateTracker />);
      act(() => f.callback?.('INITIAL_SESSION', null));
      expect(screen.getByRole('alert').textContent).toContain('invited account');
      expect(window.location.href).toBe(window.location.origin + '/');
    },
  );
  it.each([null, 'viewer'])('refuses a stale editor session when access is %s', async (data) => {
    f.client.rpc.mockResolvedValue({ data, error: null });
    render(<PrivateTracker />);
    act(() => f.callback?.('INITIAL_SESSION', session('editor')));
    expect(await screen.findByText(/has not been granted/)).toBeTruthy();
    expect(f.client.rpc).toHaveBeenCalledWith('tracker_access');
    expect(screen.queryByText(/Mounted.*tracker/)).toBeNull();
  });
  it('fails closed when the invitation check fails', async () => {
    f.client.rpc.mockRejectedValue(new Error('private database details'));
    render(<PrivateTracker />);
    act(() => f.callback?.('INITIAL_SESSION', session('editor')));
    expect((await screen.findByRole('alert')).textContent).toContain('verify access');
    expect(screen.queryByText(/Mounted.*tracker/)).toBeNull();
  });
  it('removes editor access on refresh after revocation', async () => {
    f.client.rpc.mockResolvedValueOnce({ data: 'editor', error: null }).mockResolvedValueOnce({ data: null, error: null });
    render(<PrivateTracker />);
    act(() => f.callback?.('INITIAL_SESSION', session('editor')));
    expect(await screen.findByText('Mounted editor tracker')).toBeTruthy();
    act(() => f.callback?.('TOKEN_REFRESHED', session('editor')));
    expect(await screen.findByText(/has not been granted/)).toBeTruthy();
    expect(screen.queryByText(/Mounted.*tracker/)).toBeNull();
  });
});
