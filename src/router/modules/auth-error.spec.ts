import { describe, expect, it } from 'vitest';
import route from './auth-error';

describe('controlled oauth error route', () => {
  it('stays outside the protected management shell', () => {
    expect(route.path).toBe('/auth/error');
    expect(route.name).toBe('AuthError');
    expect(route.meta?.requiresAuth).toBe(false);
  });
});
