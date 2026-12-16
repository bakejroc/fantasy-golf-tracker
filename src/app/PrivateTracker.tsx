import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createSupabaseBrowserClient, hasSupabaseConfig } from '../storage/supabaseClient';
import { Course } from '../components/ui/Course';
import App from './App';
import { getSharedRole } from './sharedAccess';

// Supabase consumes successful PKCE codes before INITIAL_SESSION. Remove any
// failed callback details without displaying provider or database errors.
function clearFailedCallback() {
  const url = new URL(window.location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const fields = ['code', 'error', 'error_code', 'error_description'];
  if (!fields.some((key) => url.searchParams.has(key) || fragment.has(key))) return false;
  fields.forEach((key) => url.searchParams.delete(key));
  if (fields.some((key) => fragment.has(key))) url.hash = '';
  window.history.replaceState(window.history.state, '', url);
  return true;
}

export default function PrivateTracker() {
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState<{ user: User; allowed: boolean } | null>(null);
  const [checking, setChecking] = useState(hasSupabaseConfig);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const client = createSupabaseBrowserClient();
  useEffect(() => {
    if (!client) return;
    let active = true;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'INITIAL_SESSION' && clearFailedCallback() && !session) {
        setError('Google sign-in did not finish. Try again with your invited account.');
      }
      const next = session?.user ?? null;
      setUser(next);
      setChecking(false);
      if (!getSharedRole(next)) setVerified(null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client]);

  // Keep the database call outside the auth listener to avoid waiting on its lock.
  useEffect(() => {
    const expected = getSharedRole(user);
    if (!client || !user || !expected) return;
    let active = true;
    const verify = async () => {
      try {
        const { data, error } = await client.rpc('tracker_access');
        if (error) throw error;
        if (active) {
          setVerified({ user, allowed: data === expected });
          setError('');
        }
      } catch {
        if (active) {
          setVerified({ user, allowed: false });
          setError('Could not verify access. Reload to try again.');
        }
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, [client, user]);

  const signIn = async () => {
    if (!client || pending) return;
    setPending(true);
    setError('');
    try {
      const result = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + '/', queryParams: { prompt: 'select_account' } },
      });
      if (result.error) throw result.error;
    } catch {
      setError('Google sign-in is unavailable. Try again shortly.');
      setPending(false);
    }
  };
  const signOut = async () => {
    setPending(false);
    setError('');
    try {
      const result = await client?.auth.signOut({ scope: 'local' });
      if (result?.error) setError('Could not sign out. Try again.');
    } catch {
      setError('Could not sign out. Try again.');
    }
  };

  if (!hasSupabaseConfig) return <App />;
  const role = getSharedRole(user);
  if (checking || (role && (verified?.user.id !== user?.id || getSharedRole(verified?.user) !== role)))
    return (
      <p role="status" className="p-6">
        Checking private tracker access…
      </p>
    );
  if (user && role && verified?.allowed)
    return (
      <>
        <div className="flex items-center justify-between bg-slate-950 px-4 py-2 text-sm text-white">
          <span>Private tracker · {role === 'editor' ? 'Editor' : 'Read-only'}</span>
          <button type="button" className="underline" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
        {error && (
          <p role="alert" className="p-3">
            {error}
          </p>
        )}
        <App key={user.id + ':' + role} sharedRole={role} />
      </>
    );

  return (
    <main className="grid min-h-screen place-items-center bg-[#e6eee6] p-4 dark:bg-[#081e1c]">
      <section className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-xl dark:bg-slate-900">
        <div className="course-banner sign-in-banner">
          <Course />
          <div className="relative text-xs font-bold uppercase tracking-[.18em] text-[#dcf18c]">Private group</div>
          <h1 className="relative mt-3 max-w-[10ch] font-serif text-4xl leading-none">Fantasy Golf Tracker</h1>
        </div>
        <div className="space-y-4 p-6 sm:p-8">
          {user ? (
            <>
              {!error && <p>Signed in, but this account has not been granted tracker access.</p>}
              <button type="button" className="underline" onClick={() => void signOut()}>
                Sign out
              </button>
            </>
          ) : (
            <div className="grid gap-4">
              <p>Use the Google account invited by the tracker owner.</p>
              <button
                type="button"
                onClick={() => void signIn()}
                disabled={pending}
                className="rounded-full border border-slate-500 bg-white px-5 py-3 font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                {pending ? 'Opening Google…' : 'Sign in with Google'}
              </button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </section>
    </main>
  );
}
