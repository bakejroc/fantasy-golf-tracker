export type SharedRole = 'viewer' | 'editor';

export function getSharedRole(user: {
  app_metadata: Record<string, unknown>;
  is_anonymous?: boolean;
} | null | undefined): SharedRole | undefined {
  if (!user || user.is_anonymous) return;
  const role = user.app_metadata.fantasy_golf_role;
  return role === 'viewer' || role === 'editor' ? role : undefined;
}
