import type { StorageStatus } from '../storage/types';

export const ADMIN_SESSION_KEY = 'fantasy-golf-tracker:admin-unlocked';

export const getConfiguredAdminPasscode = (): string | undefined => {
  const value = import.meta.env.VITE_ADMIN_PASSCODE;
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

export const canWriteForStorageMode = (storageStatus: StorageStatus, isAdminUnlocked: boolean): boolean =>
  !storageStatus.isShared || isAdminUnlocked;

export const validateAdminPasscode = (input: string, configuredPasscode?: string): boolean =>
  Boolean(configuredPasscode && input.trim() === configuredPasscode);

export const loadAdminSession = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
};

export const saveAdminSession = (isUnlocked: boolean): void => {
  if (typeof window === 'undefined') return;
  if (isUnlocked) {
    window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
  } else {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  }
};
