import { describe, expect, it } from 'vitest';
import tenantAuth from './tenant-auth';
import { TENANT_LOGOUT_CONFIRM_ROUTE_DATA } from './tenant-logout-confirm';

describe('tenant auth routes', () => {
  it('marks the parent and every child route explicitly public', () => {
    expect(tenantAuth.meta?.requiresAuth).toBe(false);
    expect((tenantAuth.children ?? []).every((route) => route.meta?.requiresAuth === false)).toBe(true);
  });

  it('exposes the provider-owned tenant logout confirmation route', () => {
    expect(TENANT_LOGOUT_CONFIRM_ROUTE_DATA.path).toBe('logout-confirm');
    expect(TENANT_LOGOUT_CONFIRM_ROUTE_DATA.meta?.requiresAuth).toBe(false);
    expect(tenantAuth.children).toContain(TENANT_LOGOUT_CONFIRM_ROUTE_DATA);
  });
});
