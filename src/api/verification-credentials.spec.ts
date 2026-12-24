import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  confirmSmsEnrollment,
  confirmTotpEnrollment,
  disableVerificationCredential,
  generateRecoveryCodes,
  listVerificationCredentials,
  recoveryCodeStatus,
  revokeRecoveryCodes,
  startSmsEnrollment,
  startTotpEnrollment,
  verificationCredentialBaseUrl,
} from './verification-credentials';

const httpClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: httpClientMock }));

describe('verification credential administration api', () => {
  beforeEach(() => {
    httpClientMock.get.mockReset();
    httpClientMock.post.mockReset();
    httpClientMock.delete.mockReset();
  });

  it('stays inside the /me/verification-credentials boundary', () => {
    expect(verificationCredentialBaseUrl).toBe('/me/verification-credentials');
  });

  it('uses the documented TOTP and SMS enrollment paths', () => {
    listVerificationCredentials();
    startTotpEnrollment();
    confirmTotpEnrollment('123456');
    startSmsEnrollment('13800001111');
    confirmSmsEnrollment('123456');
    disableVerificationCredential('SMS_OTP');
    recoveryCodeStatus();
    generateRecoveryCodes();
    revokeRecoveryCodes();

    const postUrls = httpClientMock.post.mock.calls.map((call) => call[0].url);
    const getUrls = httpClientMock.get.mock.calls.map((call) => call[0].url);
    const deleteUrls = httpClientMock.delete.mock.calls.map((call) => call[0].url);

    expect(getUrls).toEqual(['/me/verification-credentials', '/me/verification-credentials/recovery-codes']);
    expect(postUrls).toEqual([
      '/me/verification-credentials/totp/enrollment',
      '/me/verification-credentials/totp/enrollment/confirm',
      '/me/verification-credentials/sms/enrollment',
      '/me/verification-credentials/sms/enrollment/confirm',
      '/me/verification-credentials/recovery-codes',
    ]);
    expect(deleteUrls).toEqual(['/me/verification-credentials', '/me/verification-credentials/recovery-codes']);
    expect([...getUrls, ...postUrls, ...deleteUrls].every((url) => url.startsWith('/me/verification-credentials'))).toBe(true);
  });

  it('sends codes and phone numbers in the request body, never in the query string', () => {
    confirmTotpEnrollment('123456');
    startSmsEnrollment('13800001111');

    expect(httpClientMock.post.mock.calls[0][0]).toMatchObject({
      url: '/me/verification-credentials/totp/enrollment/confirm',
      data: { code: '123456' },
    });
    expect(httpClientMock.post.mock.calls[1][0]).toMatchObject({
      url: '/me/verification-credentials/sms/enrollment',
      data: { phoneNumber: '13800001111' },
    });
  });
});
