import type { RouteRecordRaw } from 'vue-router';

/**
 * 认证中心退出确认页（**无租户**兜底入口）；仅接受 Provider 会话绑定的一次性确认凭据。
 *
 * <p>正常退出链路由解析器产出带租户的确认页 `/tenant/:tenant/auth/logout-confirm`（登记项
 * `pages[logout-confirm].path`）；本路由是无租户时的顶层兜底入口，与受控异常页同族命名
 * （`/auth/**`），便于统一识别"无租户公共页"。缺少可信 client 时框架仍使用内置内联确认页。</p>
 */
export const AUTH_LOGOUT_CONFIRM_ROUTE_DATA: RouteRecordRaw = {
  path: '/auth/logout-confirm',
  name: 'AuthLogoutConfirm',
  component: () => import('@/views/oauth/logout-confirm/index.vue'),
  meta: {
    title: '退出认证中心',
    requiresAuth: false,
  },
};

export default AUTH_LOGOUT_CONFIRM_ROUTE_DATA;
