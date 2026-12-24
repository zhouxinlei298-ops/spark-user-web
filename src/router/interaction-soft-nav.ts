import type { Router } from 'vue-router';
import { setInteractionSoftNavigator } from '@/utils/oauth-interaction';

/** 服务端解析的认证页路径白名单：仅这些页面做 SPA 软导航，其余（跨前端/异常页）回退顶层导航。 */
const AUTH_PAGE_PATH_PATTERN = /^\/tenant\/[^/]+\/auth\/(login|register|forgot-password|consent|verification|logout-confirm)$/;

/**
 * 装配认证链路软导航：服务端下发的 location 命中本应用认证页路由时用 router.push
 * 做客户端跳转，避免每跳整页重载；appearance 会话缓存保证壳层无闪烁。
 */
export function installInteractionSoftNavigator(router: Router): void {
  setInteractionSoftNavigator((target) => {
    if (!AUTH_PAGE_PATH_PATTERN.test(target.pathname)) {
      return false;
    }
    router.push({ path: target.pathname, query: Object.fromEntries(target.searchParams.entries()) }).catch(() => undefined);
    return true;
  });
}
