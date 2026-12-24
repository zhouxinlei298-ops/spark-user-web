import { describe, expect, it } from 'vitest';
import { DEFAULT_OAUTH_ERROR_KEY, normalizeOauthErrorCode, normalizeOauthErrorTenant, resolveOauthErrorCopy } from './error-copy';

describe('controlled oauth error copy', () => {
  it('keeps server-provided classification codes and rejects anything else', () => {
    expect(normalizeOauthErrorCode('temporarily_unavailable')).toBe('temporarily_unavailable');
    expect(normalizeOauthErrorCode('INVALID_CLIENT')).toBe(DEFAULT_OAUTH_ERROR_KEY);
    expect(normalizeOauthErrorCode('invalid client')).toBe(DEFAULT_OAUTH_ERROR_KEY);
    expect(normalizeOauthErrorCode(undefined)).toBe(DEFAULT_OAUTH_ERROR_KEY);
  });

  it('ignores a tenant value that is not a public tenant slug', () => {
    expect(normalizeOauthErrorTenant('master')).toBe('master');
    expect(normalizeOauthErrorTenant('tenant/../x')).toBe('');
    expect(normalizeOauthErrorTenant(undefined)).toBe('');
  });

  it('falls back to the generic copy for unknown codes', () => {
    expect(resolveOauthErrorCopy('invalid_client').title).toBe('应用接入异常');
    expect(resolveOauthErrorCopy('account_disabled').title).toBe('账号已停用');
    expect(resolveOauthErrorCopy('account_locked').title).toBe('登录尝试次数过多');
    expect(resolveOauthErrorCopy('identity_unresolved').title).toBe('登录身份无法解析');
    expect(resolveOauthErrorCopy('social_provider_not_found').title).toBe('登录方式不可用');
    expect(resolveOauthErrorCopy('unexpected_code').title).toBe(resolveOauthErrorCopy(DEFAULT_OAUTH_ERROR_KEY).title);
  });
});
