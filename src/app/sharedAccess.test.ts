import { describe, expect, it } from 'vitest';
import { getSharedRole } from './sharedAccess';

describe('private tracker roles', () => {
  it('accepts a trusted editor or viewer claim', () => {
    expect(getSharedRole({ app_metadata: { fantasy_golf_role: 'editor' } })).toBe('editor');
    expect(getSharedRole({ app_metadata: { fantasy_golf_role: 'viewer' } })).toBe('viewer');
  });
  it('rejects anonymous, missing and malformed claims', () => {
    expect(getSharedRole(null)).toBeUndefined();
    expect(getSharedRole({ app_metadata: {} })).toBeUndefined();
    expect(getSharedRole({ app_metadata: { fantasy_golf_role: 'editor' }, is_anonymous: true })).toBeUndefined();
    expect(getSharedRole({ app_metadata: { fantasy_golf_role: ['editor'] } })).toBeUndefined();
  });
});
