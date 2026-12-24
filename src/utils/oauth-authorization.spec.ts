import { afterEach, describe, expect, it, vi } from 'vitest';

import { startManagementAuthorization } from './oauth-authorization';

describe('oauth authorization recovery', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubWindow(pathname = '/users') {
    const values = new Map<string, string>();
    const assign = vi.fn();
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
      location: {
        origin: 'https://console.example.test',
        pathname,
        assign,
      },
    });
    return { values, assign };
  }

  it('keeps normal session recovery on the silent SSO path', async () => {
    const { assign } = stubWindow();

    await startManagementAuthorization({ returnTo: '/users' });

    expect(assign).toHaveBeenCalledTimes(1);
    const url = new URL(String(assign.mock.calls[0][0]));
    expect(url.pathname.endsWith('/bff/login')).toBe(true);
    expect(url.searchParams.get('return_path')).toBe('/users');
    expect(url.searchParams.get('prompt')).toBeNull();
  });

  it('forces re-authentication after an authorization failure', async () => {
    const { assign } = stubWindow();

    await startManagementAuthorization({ forceLogin: true });

    expect(assign).toHaveBeenCalledTimes(1);
    const url = new URL(String(assign.mock.calls[0][0]));
    expect(url.pathname.endsWith('/bff/login')).toBe(true);
    expect(url.searchParams.get('prompt')).toBe('login');
  });

  it.each(['330300', 'master'])('never starts management login from tenant %s authentication pages', async (tenant) => {
    const { assign, values } = stubWindow(`/tenant/${tenant}/auth/login`);

    await expect(startManagementAuthorization({ forceLogin: true })).rejects.toThrow('请返回发起登录的应用');

    expect(assign).not.toHaveBeenCalled();
    expect(values.size).toBe(0);
  });
});
