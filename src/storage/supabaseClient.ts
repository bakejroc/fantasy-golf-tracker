import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);

let browserClient: SupabaseClient | undefined;

export const createSupabaseBrowserClient = (): SupabaseClient | undefined => {
  if (!hasSupabaseConfig) return undefined;
  return (browserClient ??= createClient(supabaseUrl, supabaseAnonKey, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  }));
};
