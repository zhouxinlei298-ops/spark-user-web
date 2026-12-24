/** master 租户继续使用发布品牌化前的认证页基线。 */
export const MASTER_TENANT_ID = 'master';

export function isMasterTenant(tenant: unknown): boolean {
  return tenant === MASTER_TENANT_ID;
}

/** Route tenant takes precedence; an explicit fallback only controls public-page appearance. */
export function resolveAppearanceTenant(routeTenant: unknown, appearanceTenant: unknown): string {
  const value = routeTenant ?? appearanceTenant;
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(value) ? value : '';
}
