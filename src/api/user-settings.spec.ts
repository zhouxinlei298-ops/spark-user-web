import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  changeMyPassword,
  sendMyPasswordChangeCode,
  confirmMyEmailContactChange,
  confirmMyPhoneContactChange,
  pageMyLoginLogs,
  revokeAllMyAuthorizations,
  startMyEmailContactChange,
  startMyPhoneContactChange,
} from './user-settings';

const httpClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: httpClientMock }));

describe('user settings administration api', () => {
  beforeEach(() => {
    httpClientMock.get.mockReset();
    httpClientMock.post.mockReset();
    httpClientMock.delete.mockReset();
  });

  it('uses the intended contact-change paths and payloads', () => {
    startMyPhoneContactChange('13800001111');
    confirmMyPhoneContactChange('13800001111', '123456');
    startMyEmailContactChange('user@example.test');
    confirmMyEmailContactChange('user@example.test', '654321');

    expect(httpClientMock.post.mock.calls.map((call) => call[0])).toEqual([
      {
        url: '/me/contact/phone/code',
        data: { phoneNumber: '13800001111' },
      },
      {
        url: '/me/contact/phone',
        data: { phoneNumber: '13800001111', code: '123456' },
      },
      {
        url: '/me/contact/email/code',
        data: { email: 'user@example.test' },
      },
      {
        url: '/me/contact/email',
        data: { email: 'user@example.test', code: '654321' },
      },
    ]);
  });

  it('uses authenticated personal endpoints for password verification and change', () => {
    sendMyPasswordChangeCode('13800001111');
    changeMyPassword({ phoneNumber: '13800001111', verificationCode: '123456', password: 'newPassword123' });
    expect(httpClientMock.post.mock.calls.map((call) => call[0])).toEqual([
      { url: '/me/password/code', data: { phoneNumber: '13800001111' } },
      { url: '/me/password', data: { phoneNumber: '13800001111', verificationCode: '123456', password: 'newPassword123' } },
    ]);
  });

  it('queries the full login history with current and size query parameters', () => {
    pageMyLoginLogs({ current: 2, size: 20 });

    expect(httpClientMock.get).toHaveBeenCalledWith({
      url: '/me/login-logs',
      params: { current: 2, size: 20 },
    });
  });

  it('revokes all authorizations with a body-less DELETE request', () => {
    revokeAllMyAuthorizations();

    expect(httpClientMock.delete).toHaveBeenCalledWith({
      url: '/me/authorizations/revoke-all',
    });
  });
});
