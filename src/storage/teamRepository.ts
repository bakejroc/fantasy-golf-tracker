import { createLocalStorageRepository } from './localStorageRepository';
import { createSupabaseBrowserClient, hasSupabaseConfig } from './supabaseClient';
import { createSupabaseRepository } from './supabaseRepository';
import type { SharedRole } from '../app/sharedAccess';
import type { TeamRepository } from './types';

export const createTeamRepository = (sharedRole?: SharedRole): TeamRepository => {
  if (!hasSupabaseConfig) return createLocalStorageRepository();

  const supabase = createSupabaseBrowserClient();
  if (!supabase) return createLocalStorageRepository();

  return createSupabaseRepository(supabase, sharedRole === 'viewer');
};
