import { describe, expect, it } from 'vitest';
import route from './auth-logout-confirm';

describe('logout confirm route', () => {
  it('stays outside the protected management shell', () => {
    expect(route.path).toBe('/auth/logout-confirm');
    expect(route.name).toBe('AuthLogoutConfirm');
    expect(route.meta?.requiresAuth).toBe(false);
  });
});
