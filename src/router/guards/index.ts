import { message as Message } from 'antdv-next';
import { isPublicRoute } from '@sparkzxl/ui-components';
import NProgress from 'nprogress';
import type { RouteLocationNormalized, Router } from 'vue-router';
import usePermission from '@/hooks/permission';
import { useTabBarStore, useUserStore } from '@/store';
import { DEFAULT_ROUTE_NAME, FORBIDDEN_ERROR, INTERNAL_SERVER_ERROR, REDIRECT_ROUTE_NAME } from '@/router/constants';
import { describeOAuthProtocolError, toOAuthProtocolError } from '@/utils/oauth-protocol-error';
import { hasManagementAuthorizationAttempt, startManagementAuthorization } from '@/utils/oauth-authorization';
import { isBffUnauthorized } from '@/utils/bff-session';

// 统一壳层只保留顶部进度条；关闭 NProgress 固定在右上角的默认 spinner，
// 避免所有路由切换都在窗口最右侧出现一个与页面无关的转圈。
NProgress.configure({ showSpinner: false });

function resolveAuthorizedRoute(route: RouteLocationNormalized) {
  const permission = usePermission();
  if (permission.accessRouter(route)) {
    return true;
  }
  return FORBIDDEN_ERROR;
}

export function installRouterGuards(router: Router): void {
  router.beforeEach(async (to) => {
    NProgress.start();

    if (isPublicRoute(to)) {
      return true;
    }

    const userStore = useUserStore();
    try {
      if (!userStore.sessionReady) {
        await userStore.info();
      }
      return resolveAuthorizedRoute(to);
    } catch (error) {
      if (!isBffUnauthorized(error) && !toOAuthProtocolError(error)) {
        return INTERNAL_SERVER_ERROR;
      }

      userStore.resetInfo();
      if (hasManagementAuthorizationAttempt()) {
        // 认证失败属于 401（未认证）场景，落到恢复页引导重新登录；403 仅用于已登录但无权限。
        return {
          path: '/401',
          query: { auth_error: 'authorization_failed' },
          replace: true,
        };
      }
      try {
        await startManagementAuthorization({ returnTo: to.fullPath });
      } catch (authorizationError) {
        Message.error(describeOAuthProtocolError(authorizationError, '无法重新发起统一认证'));
      }
      return false;
    }
  });

  router.afterEach((to) => {
    NProgress.done();
    // 记录多标签页：仅 root 布局下的真实页面（排除 redirect 中转），redirect/纯重定向路由天然不会进入
    if (to.name && to.name !== REDIRECT_ROUTE_NAME && to.matched.some((item) => item.name === DEFAULT_ROUTE_NAME)) {
      useTabBarStore().addTab(to);
    }
  });

  router.onError(() => {
    NProgress.done();
  });
}
