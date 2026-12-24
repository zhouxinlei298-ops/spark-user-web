import { describe, expect, it } from 'vitest';

import { toPersonalInfo, type BffSessionPayload } from './bff-session';

/** 真实 `/bff/session` 响应：主体声明（蛇形命名）+ 会话字段。 */
const SESSION_PAYLOAD: BffSessionPayload = {
  tenant_id: 'master',
  sub: '1248084109452902400',
  birthdate: '2001-05-17',
  email_verified: false,
  gender: '男',
  amr: ['pwd', 'otp', 'totp'],
  iss: 'http://localhost:3000/api',
  phone_number_verified: false,
  preferred_username: 'admin',
  nonce: 'y5COcOcHAdPEsYxS4MTDiTmu7vo2lbGSHYBLneeKzxA',
  aud: ['master'],
  acr: 'urn:spark-iam:acr:mfa',
  auth_time: '1789544616',
  userTypeName: '管理用户',
  name: '管理员',
  nickname: '管理员',
  phone_number: '188****0664',
  userType: 'master',
  exp: '2026-09-17 15:43:43',
  iat: '2026-09-16 15:43:43',
  email: 'z***@163.com',
  csrf_token: 'n3SlCsTeMK0fDyPugdFJl0KS3bAtRwVESxFUl2rJucM',
  can_switch_tenant: true,
};

describe('BFF session profile normalization', () => {
  it('maps OIDC claim names onto the camelCase profile fields used by the user store', () => {
    expect(toPersonalInfo(SESSION_PAYLOAD)).toEqual({
      id: '1248084109452902400',
      userCode: undefined,
      username: 'admin',
      nickname: '管理员',
      name: '管理员',
      gender: '男',
      // 受保护字段以脱敏值下发，前端保持原样交给后端按“掩码回传”保留原密文
      phoneNumber: '188****0664',
      phoneNumberVerified: false,
      email: 'z***@163.com',
      emailVerified: false,
      birthdate: '2001-05-17',
      avatar: undefined,
      address: undefined,
      tenantId: 'master',
      userType: 'master',
      userTypeName: '管理用户',
      createdAt: undefined,
      canSwitchTenant: true,
    });
  });

  it('uses preferred_username and accepts username only as a legacy fallback', () => {
    const payload: BffSessionPayload = {
      ...SESSION_PAYLOAD,
      sub: '1',
      preferred_username: 'admin-master',
      phone_number: '188****0664',
      picture: 'https://cdn.example.com/claim-avatar.png',
      id: 1248084109452902400,
      userCode: 'U-1001',
      username: 'legacy-conflict',
      phoneNumber: '18800000664',
      avatar: 'https://cdn.example.com/avatar.png',
      createdAt: '2026-01-01 08:00:00',
      canSwitchTenant: false,
    };

    expect(toPersonalInfo(payload)).toMatchObject({
      id: '1248084109452902400',
      userCode: 'U-1001',
      username: 'admin-master',
      phoneNumber: '18800000664',
      avatar: 'https://cdn.example.com/avatar.png',
      createdAt: '2026-01-01 08:00:00',
      canSwitchTenant: true,
    });
  });

  it('supports username only for a legacy session without preferred_username', () => {
    const legacyPayload: BffSessionPayload = { ...SESSION_PAYLOAD };
    delete legacyPayload.preferred_username;
    expect(toPersonalInfo({ ...legacyPayload, username: 'legacy-admin' }).username).toBe('legacy-admin');
  });

  it('falls back to the claim avatar when no profile enrichment is present', () => {
    expect(toPersonalInfo({ ...SESSION_PAYLOAD, picture: 'https://cdn.example.com/picture.png' }).avatar).toBe(
      'https://cdn.example.com/picture.png',
    );
  });

  it('returns empty fields without switching tenant permission for an empty session', () => {
    const info = toPersonalInfo(undefined);
    expect(info.id).toBeUndefined();
    expect(info.username).toBeUndefined();
    expect(info.phoneNumber).toBeUndefined();
    expect(info.tenantId).toBeUndefined();
    expect(info.canSwitchTenant).toBe(false);
  });
});
