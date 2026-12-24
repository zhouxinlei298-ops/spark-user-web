import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY,
  consumeManagementReloginRequest,
  hasManagementAuthorizationAttempt,
  requestManagementReloginOnce,
} from './authorization-recovery-request';

describe('authorization recovery request marker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubSessionStorage() {
    const values = new Map<string, string>();
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });
    return values;
  }

  it('uses the existing management authorization attempt key', () => {
    const values = stubSessionStorage();

    expect(hasManagementAuthorizationAttempt()).toBe(false);
    values.set(MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY, '1');
    expect(hasManagementAuthorizationAttempt()).toBe(true);
  });

  it('consumes an explicit relogin request exactly once', () => {
    stubSessionStorage();

    expect(consumeManagementReloginRequest()).toBe(false);

    requestManagementReloginOnce();
    expect(consumeManagementReloginRequest()).toBe(true);
    expect(consumeManagementReloginRequest()).toBe(false);
  });
});
