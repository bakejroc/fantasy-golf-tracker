import { describe, expect, it } from 'vitest';
import type { StorageStatus } from '../storage/types';
import { canWriteForStorageMode, validateAdminPasscode } from './adminMode';

const sharedStatus: StorageStatus = {
  mode: 'supabase',
  label: 'Shared',
  detail: 'Shared storage',
  isShared: true,
};

const localStatus: StorageStatus = {
  mode: 'localStorage',
  label: 'Local',
  detail: 'Local storage',
  isShared: false,
};

describe('admin mode helpers', () => {
  it('requires admin unlock for shared storage writes', () => {
    expect(canWriteForStorageMode(sharedStatus, false)).toBe(false);
    expect(canWriteForStorageMode(sharedStatus, true)).toBe(true);
  });

  it('keeps local browser storage writable without admin unlock', () => {
    expect(canWriteForStorageMode(localStatus, false)).toBe(true);
  });

  it('validates a configured passcode', () => {
    expect(validateAdminPasscode('let-me-in', 'let-me-in')).toBe(true);
    expect(validateAdminPasscode('wrong', 'let-me-in')).toBe(false);
    expect(validateAdminPasscode('anything')).toBe(false);
  });
});
