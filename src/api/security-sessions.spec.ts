import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listMyBffSessions, revokeAllMySsoSessions, revokeMyBffSession, revokeMyOtherBffSessions } from './security-sessions';

const httpClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: httpClientMock }));

describe('security sessions api', () => {
  beforeEach(() => {
    httpClientMock.get.mockReset();
    httpClientMock.post.mockReset();
    httpClientMock.delete.mockReset();
  });

  it('lists BFF sessions as plain JSON without envelope unwrapping', () => {
    listMyBffSessions();

    expect(httpClientMock.get).toHaveBeenCalledWith({
      url: '/bff/security/sessions',
      response: { skipUnwrap: true },
    });
    expect(httpClientMock.post).not.toHaveBeenCalled();
    expect(httpClientMock.delete).not.toHaveBeenCalled();
  });

  it('revokes a single BFF session by the opaque public handle only', () => {
    revokeMyBffSession('handle-a/b');

    expect(httpClientMock.delete).toHaveBeenCalledWith({
      // 句柄作为路径参数必须编码，防止拼接出额外路径段。
      url: '/bff/security/sessions/handle-a%2Fb',
      response: { skipUnwrap: true },
    });
  });

  it('revokes other BFF sessions on the dedicated others endpoint', () => {
    revokeMyOtherBffSessions();

    expect(httpClientMock.delete).toHaveBeenCalledWith({
      url: '/bff/security/sessions/others',
      response: { skipUnwrap: true },
    });
  });

  it('revokes current-tenant SSO sessions through the admin envelope channel', () => {
    revokeAllMySsoSessions();

    expect(httpClientMock.post).toHaveBeenCalledWith({
      url: '/me/sso-sessions/revoke-all',
    });
  });
});
