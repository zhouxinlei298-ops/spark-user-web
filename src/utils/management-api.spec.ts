import { describe, expect, it } from 'vitest';

import { isManagementBffRoute, toManagementApiUrl } from './management-api';

describe('management API URL rewriting', () => {
  it('rewrites only administration API paths to the management BFF route', () => {
    expect(toManagementApiUrl('/admin/platform/signing-keys')).toBe('/bff/admin/platform/signing-keys');
    expect(toManagementApiUrl('/admin/platform/signing-keys/publish')).toBe('/bff/admin/platform/signing-keys/publish');
    expect(toManagementApiUrl('/admin/platform/security-audit-outbox/metrics')).toBe('/bff/admin/platform/security-audit-outbox/metrics');
  });

  it('keeps authorization-server interaction and public tenant account routes unchanged', () => {
    expect(toManagementApiUrl('/oauth/interactions/resume')).toBe('/oauth/interactions/resume');
    expect(toManagementApiUrl('/oauth/interactions/i-1/totp/enrollment')).toBe('/oauth/interactions/i-1/totp/enrollment');
    expect(toManagementApiUrl('/330300/registration/start')).toBe('/330300/registration/start');
    expect(toManagementApiUrl('/master/auth/login/policy')).toBe('/master/auth/login/policy');
    expect(toManagementApiUrl('/bff/session')).toBe('/bff/session');
  });

  it('identifies routes that carry management BFF session context', () => {
    expect(isManagementBffRoute('/bff')).toBe(true);
    expect(isManagementBffRoute('/bff/admin/user/page')).toBe(true);
    expect(isManagementBffRoute('/oauth/interactions/resume')).toBe(false);
    expect(isManagementBffRoute('/330300/registration/start')).toBe(false);
  });
});

describe('self-service URL rewriting (A-24)', () => {
  it('rewrites /me paths to the BFF self-service route', () => {
    expect(toManagementApiUrl('/me/info')).toBe('/bff/me/info');
    expect(toManagementApiUrl('/me/password')).toBe('/bff/me/password');
    expect(toManagementApiUrl('/me/passkeys/registration')).toBe('/bff/me/passkeys/registration');
  });

  it('keeps non-self-service paths unchanged', () => {
    expect(toManagementApiUrl('/me')).toBe('/me');
    expect(toManagementApiUrl('/medical-records/list')).toBe('/medical-records/list');
    expect(toManagementApiUrl('/oauth/userinfo')).toBe('/oauth/userinfo');
  });
});
