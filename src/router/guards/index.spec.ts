import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RouteLocationNormalized, Router } from 'vue-router';

import { installRouterGuards } from './index';

const userStore = vi.hoisted(() => ({
  info: vi.fn(),
  resetInfo: vi.fn(),
  sessionReady: false,
}));
const startManagementAuthorization = vi.hoisted(() => vi.fn());

// UI 库是全量入口；router 单测只消费纯路由工具，不引入 Ace 等浏览器侧资源。
vi.mock('@sparkzxl/ui-components', () => ({
  isPublicRoute: (route: RouteLocationNormalized) => route.meta?.requiresAuth === false,
}));

vi.mock('@/store', () => ({
  useUserStore: () => userStore,
}));

vi.mock('@/hooks/permission', () => ({
  default: vi.fn(),
}));

vi.mock('@/utils/oauth-protocol-error', () => ({
  describeOAuthProtocolError: vi.fn(),
  toOAuthProtocolError: vi.fn(),
}));

vi.mock('nprogress', () => ({
  default: {
    start: vi.fn(),
    done: vi.fn(),
    configure: vi.fn(),
  },
}));

vi.mock('antdv-next', () => ({
  Message: {
    error: vi.fn(),
  },
}));

vi.mock('@/utils/oauth-authorization', () => ({
  hasManagementAuthorizationAttempt: () => true,
  startManagementAuthorization,
}));

describe('router authorization recovery guard', () => {
  beforeEach(() => {
    userStore.info.mockReset();
    userStore.resetInfo.mockClear();
    startManagementAuthorization.mockReset();
  });

  it('opens signed-out without session initialization or automatic login', async () => {
    const beforeEachMock = vi.fn();
    installRouterGuards({ beforeEach: beforeEachMock, afterEach: vi.fn(), onError: vi.fn() } as unknown as Router);
    const route = { fullPath: '/signed-out', meta: { requiresAuth: false } } as unknown as RouteLocationNormalized;
    await expect(beforeEachMock.mock.calls[0][0](route)).resolves.toBe(true);
    expect(userStore.info).not.toHaveBeenCalled();
    expect(startManagementAuthorization).not.toHaveBeenCalled();
  });

  it('opens tenant signed-out without session initialization or automatic login', async () => {
    const beforeEachMock = vi.fn();
    installRouterGuards({ beforeEach: beforeEachMock, afterEach: vi.fn(), onError: vi.fn() } as unknown as Router);
    // 展示租户只来自路由参数且仅影响品牌：篡改为任意 slug 仍不触发会话初始化或自动登录。
    const route = {
      fullPath: '/tenant/attacker/signed-out',
      params: { tenant: 'attacker' },
      meta: { requiresAuth: false },
    } as unknown as RouteLocationNormalized;
    await expect(beforeEachMock.mock.calls[0][0](route)).resolves.toBe(true);
    expect(userStore.info).not.toHaveBeenCalled();
    expect(startManagementAuthorization).not.toHaveBeenCalled();
  });

  it('stops a repeated BFF authorization attempt on the recovery page', async () => {
    const beforeEachMock = vi.fn();
    const router = {
      beforeEach: beforeEachMock,
      afterEach: vi.fn(),
      onError: vi.fn(),
    } as unknown as Router;
    installRouterGuards(router);
    const guard = beforeEachMock.mock.calls[0][0] as (to: RouteLocationNormalized, from: RouteLocationNormalized) => Promise<unknown>;
    const route = {
      fullPath: '/dashboard',
      matched: [{ meta: { requiresAuth: true } }],
    } as unknown as RouteLocationNormalized;
    userStore.info.mockRejectedValue({ status: 401 });

    await expect(guard(route, route)).resolves.toEqual({
      path: '/401',
      query: { auth_error: 'authorization_failed' },
      replace: true,
    });

    expect(userStore.resetInfo).toHaveBeenCalled();
    expect(startManagementAuthorization).not.toHaveBeenCalled();
  });
});
