import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useUser from './user';

const mocks = vi.hoisted(() => ({
  initiate: vi.fn(),
  localLogout: vi.fn(),
  clearAttempt: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('@/api/login', () => ({ initiateBffLogout: mocks.initiate }));
vi.mock('@/store', () => ({ useUserStore: () => ({ logout: mocks.localLogout }) }));
vi.mock('@/utils/oauth-authorization', () => ({ clearManagementAuthorizationAttempt: mocks.clearAttempt }));

describe('management logout navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.localLogout.mockResolvedValue(undefined);
    vi.stubGlobal('window', {
      location: { origin: 'https://web.example.com', assign: mocks.navigate },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('navigates to the managed Provider after backend logout without repeating local logout', async () => {
    mocks.initiate.mockResolvedValue({ logoutUri: 'https://op.example.com/logout?state=opaque' });
    await useUser().logout();
    expect(mocks.navigate).toHaveBeenCalledWith('https://op.example.com/logout?state=opaque');
    expect(mocks.localLogout).not.toHaveBeenCalled();
    expect(mocks.clearAttempt).toHaveBeenCalledOnce();
  });

  it('opens the neutral page when only local logout is available', async () => {
    mocks.initiate.mockResolvedValue({ logoutUri: 'https://web.example.com/signed-out' });
    await useUser().logout();
    expect(mocks.navigate).toHaveBeenCalledWith('https://web.example.com/signed-out');
    expect(mocks.localLogout).not.toHaveBeenCalled();
  });

  it('navigates to an internal HTTP Provider for K8s deployments', async () => {
    const logoutUri = 'http://spark-user-web.apollo-test.svc.cluster.local/api/oauth/logout?state=opaque';
    mocks.initiate.mockResolvedValue({ logoutUri });

    await useUser().logout();

    expect(mocks.navigate).toHaveBeenCalledWith(logoutUri);
    expect(mocks.localLogout).not.toHaveBeenCalled();
    expect(mocks.clearAttempt).toHaveBeenCalledOnce();
  });

  // 恶意导航输入用于验证协议拒绝，不执行脚本。
  // eslint-disable-next-line no-script-url
  it.each(['javascript:alert(1)', 'https://user:password@op.example.com/logout'])(
    'rejects unsafe navigation %s and falls back to local state cleanup',
    async (logoutUri) => {
      mocks.initiate.mockResolvedValue({ logoutUri });
      await useUser().logout();
      expect(mocks.localLogout).toHaveBeenCalledOnce();
      expect(mocks.navigate).toHaveBeenCalledWith('/signed-out');
    },
  );

  it('opens the neutral page even when logout initiation fails', async () => {
    mocks.initiate.mockRejectedValue(new Error('unavailable'));
    mocks.localLogout.mockRejectedValue(new Error('unavailable'));
    await expect(useUser().logout()).resolves.toBeUndefined();
    expect(mocks.navigate).toHaveBeenCalledWith('/signed-out');
  });

  it('falls back to local state cleanup when initiation fails', async () => {
    mocks.initiate.mockRejectedValue(new Error('unavailable'));
    await useUser().logout();
    expect(mocks.localLogout).toHaveBeenCalledOnce();
    expect(mocks.navigate).toHaveBeenCalledWith('/signed-out');
  });
});
