import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * 公共退出页契约：中性页与展示租户页都是匿名公共路由，
 * 展示租户只来自服务端给出（经 BFF 302）的路由参数，且不授予任何授权上下文。
 */
describe('public signed-out routes', () => {
  const routes = readFileSync(new URL('../routes.ts', import.meta.url), 'utf8');
  const view = readFileSync(new URL('../../views/signed-out/index.vue', import.meta.url), 'utf8');

  it('registers neutral and tenant signed-out as anonymous routes', () => {
    expect(routes).toContain("path: '/signed-out'");
    expect(routes).toContain("path: '/tenant/:tenant/signed-out'");
    const signedOutBlocks = routes.split("path: '/signed-out'")[1] ?? '';
    expect(signedOutBlocks.slice(0, 600)).toContain('requiresAuth: false');
    expect(routes.split("path: '/tenant/:tenant/signed-out'")[1]?.slice(0, 400)).toContain('requiresAuth: false');
  });

  it('falls back to the neutral page for an invalid display tenant', () => {
    // 非法 slug 不得停留在 /tenant/<非法值>/signed-out（否则会被读成"某个租户的退出页"）。
    expect(routes).toContain('beforeEnter');
    expect(routes).toContain("path: '/signed-out', replace: true");
  });

  it('derives display tenant only from the route param and never from query', () => {
    expect(view).toContain('route.params.tenant');
    expect(view).not.toContain('route.query.tenant');
  });

  it('does not load management session state or auto-login on mount', () => {
    // 公共退出页只读取主题与展示租户；不得引入用户 Store、会话初始化或自动授权。
    expect(view).not.toContain('useUserStore');
    expect(view).not.toContain('userStore.info');
    expect(view).not.toContain('onMounted');
    // 只有用户点击按钮才发起新的管理后台授权。
    expect(view).toContain("startManagementAuthorization({ returnTo: '/' })");
    expect(view).toContain('@click="reenterManagementConsole"');
  });
});
