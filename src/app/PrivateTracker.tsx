import { useEffect, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { createSupabaseBrowserClient, hasSupabaseConfig } from '../storage/supabaseClient';
import App from './App';
import { getSharedRole } from './sharedAccess';

export default function PrivateTracker() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(hasSupabaseConfig);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const client = createSupabaseBrowserClient();
  useEffect(() => {
    if (!client) return;
    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setChecking(false);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [client]);

  const signIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!client || pending) return;
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError('');
    try {
      const result = await client.auth.signInWithPassword({
        email: String(form.get('email') ?? '').trim(), password: String(form.get('password') ?? ''),
      });
      if (result.error) setError('Sign-in failed. Check your details or contact the tracker owner.');
    } catch {
      setError('Sign-in is unavailable. Try again shortly.');
    } finally { setPending(false); }
  };
  const signOut = async () => {
    setError('');
    try {
      const result = await client?.auth.signOut({ scope: 'local' });
      if (result?.error) setError('Could not sign out. Try again.');
    } catch { setError('Could not sign out. Try again.'); }
  };

  if (!hasSupabaseConfig) return <App />;
  if (checking) return <p role="status" className="p-6">Checking private tracker access…</p>;
  const role = getSharedRole(user);
  if (user && role) return (
    <>
      <div className="flex items-center justify-between bg-slate-950 px-4 py-2 text-sm text-white">
        <span>Private tracker · {role === 'editor' ? 'Editor' : 'Read-only'}</span>
        <button type="button" className="underline" onClick={() => void signOut()}>Sign out</button>
      </div>
      {error && <p role="alert" className="p-3">{error}</p>}
      <App key={user.id + ':' + role} sharedRole={role} />
    </>
  );

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-black">Fantasy Golf Tracker</h1>
      {user ? (
        <>
          <p>Signed in, but this account has not been granted tracker access.</p>
          <button type="button" className="underline" onClick={() => void signOut()}>Sign out</button>
        </>
      ) : (
        <form className="grid gap-3" onSubmit={(e) => void signIn(e)}>
          <p>Sign in with an account provided by the tracker owner.</p>
          <label>Email <input className="block w-full rounded border p-2" name="email" type="email" autoComplete="username" required /></label>
          <label>Password <input className="block w-full rounded border p-2" name="password" type="password" autoComplete="current-password" required /></label>
          <button type="submit" disabled={pending} className="rounded bg-emerald-700 p-2 text-white disabled:opacity-60">{pending ? 'Signing in…' : 'Sign in'}</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
