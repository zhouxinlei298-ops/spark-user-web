import { describe, expect, it, vi } from 'vitest';

import { describeOAuthProtocolError, describePasskeyError, toOAuthProtocolError } from './oauth-protocol-error';

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: {} }));

describe('OAuth protocol errors', () => {
  it('renders a missing authorization interaction as an expired login request', () => {
    const error = {
      status: 404,
      data: { error: 'not_found' },
    };

    expect(toOAuthProtocolError(error)).toMatchObject({ code: 'not_found', protocolCode: 'not_found', status: 404 });
    expect(describeOAuthProtocolError(error, '请求失败')).toBe('本次登录请求已失效或不存在，请返回发起登录的应用后重试');
  });

  it('renders identity and social-provider failures with distinct messages', () => {
    expect(
      describeOAuthProtocolError(
        { data: { error: 'invalid_grant', iam_error_code: 'identity_unresolved', error_description: '无法解析登录身份' } },
        '请求失败',
      ),
    ).toBe('登录身份无法解析，请返回发起登录的应用后重试');
    expect(
      describeOAuthProtocolError(
        { data: { error: 'invalid_request', iam_error_code: 'social_provider_not_found', error_description: '社交登录提供方未配置' } },
        '请求失败',
      ),
    ).toBe('该登录方式未配置或已停用，请更换其它登录方式');
  });

  it('renders expected verification failures with actionable messages', () => {
    expect(describeOAuthProtocolError({ data: { error: 'verification_code_invalid' } }, '验证码校验失败，请重试')).toBe(
      '验证码校验失败，请重新输入或更换验证方式',
    );
    expect(describeOAuthProtocolError({ data: { error: 'verification_command_required' } }, '验证码校验失败，请重试')).toBe(
      '本次验证交互已失效，请返回登录页重新发起验证',
    );
    expect(describeOAuthProtocolError({ data: { error: 'verification_method_mismatch' } }, '验证码校验失败，请重试')).toBe(
      '验证方式已发生变化，请刷新页面后重新选择验证方式',
    );
  });

  it('renders server failures without exposing internal details', () => {
    expect(describeOAuthProtocolError({ data: { error: 'server_error', error_description: 'internal detail' } }, '请求失败')).toBe(
      '登录服务暂时不可用，请稍后重试。',
    );
    expect(describeOAuthProtocolError({ data: { error: 'temporarily_unavailable' } }, '请求失败')).toBe('登录服务暂时不可用，请稍后重试。');
  });

  it('keeps unverified credential failures indistinguishable', () => {
    expect(
      describeOAuthProtocolError(
        {
          data: {
            error: 'invalid_grant',
            iam_error_code: 'invalid_credentials',
            error_description: 'wrong password',
          },
        },
        '请求失败',
      ),
    ).toBe('账号或密码错误，请重新输入。');
  });

  it('renders a verified disabled account as an actionable account-state error', () => {
    expect(
      describeOAuthProtocolError(
        {
          data: {
            error: 'invalid_grant',
            iam_error_code: 'account_disabled',
            error_description: 'The account is disabled',
          },
        },
        '请求失败',
      ),
    ).toBe('当前账号已停用，请联系所属租户管理员。');
  });

  it('renders the server-provided relative retry time after a verified password', () => {
    expect(
      describeOAuthProtocolError(
        {
          data: {
            error: 'invalid_grant',
            iam_error_code: 'account_locked',
            error_description: '登录尝试次数过多，为保护账号已临时限制登录，请约 2 分钟后重试。',
          },
        },
        '请求失败',
      ),
    ).toBe('登录尝试次数过多，为保护账号已临时限制登录，请约 2 分钟后重试。');
    expect(describeOAuthProtocolError({ data: { error: 'invalid_grant', iam_error_code: 'account_locked' } }, '请求失败')).toBe(
      '登录尝试次数过多，为保护账号已临时限制登录，请稍后重试。',
    );
  });

  /**
   * 设备侧的旧 Passkey 不会因服务端撤销而消失：服务端给出可区分错误码，页面必须提示先清理设备侧凭据，
   * 否则用户只会看到「Passkey 验证未完成，请重试」而无法自救。
   */
  it('renders revoked or unknown passkey credentials with a device-side cleanup hint', () => {
    const unknownHint = '该 Passkey 已在服务端失效或未被识别；请先在设备（iCloud 钥匙串 / 系统密码）中删除该 Passkey，再重新登录或注册';
    const notActiveHint =
      '该 Passkey 已在服务端撤销或停用；请先在设备（iCloud 钥匙串 / 系统密码）中删除该 Passkey，再重新注册或改用其它登录方式';

    const staleCredentialHints = new Map([
      ['passkey_credential_unknown', unknownHint],
      ['passkey_credential_not_active', notActiveHint],
    ]);
    staleCredentialHints.forEach((hint, code) => {
      const error = {
        data: {
          error: 'invalid_request',
          iam_error_code: code,
          error_description: 'server detail',
        },
      };
      expect(describePasskeyError(error)).toBe(hint);
      expect(describeOAuthProtocolError(error, '请求失败')).toBe(hint);
      expect(toOAuthProtocolError(error)).toMatchObject({ code, protocolCode: 'invalid_request' });
    });

    expect(describePasskeyError({ data: { error: 'passkey_assertion_rejected' } })).toBe(
      'Passkey 校验未通过，请重试；若反复失败请重新注册该设备的 Passkey',
    );
  });
});
