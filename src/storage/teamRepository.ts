import { createLocalStorageRepository } from './localStorageRepository';
import { createSupabaseBrowserClient, hasSupabaseConfig } from './supabaseClient';
import { createSupabaseRepository } from './supabaseRepository';
import type { TeamRepository } from './types';

export const createTeamRepository = (): TeamRepository => {
  if (!hasSupabaseConfig) return createLocalStorageRepository();

  const supabase = createSupabaseBrowserClient();
  if (!supabase) return createLocalStorageRepository();

  return createSupabaseRepository(supabase);
};
