import type { RouteRecordRaw } from 'vue-router';

/** 租户认证中心外部退出确认页；仅承载 Provider 会话绑定的一次性确认凭据。 */
export const TENANT_LOGOUT_CONFIRM_ROUTE_DATA: RouteRecordRaw = {
  path: 'logout-confirm',
  name: 'TenantAuthLogoutConfirm',
  component: () => import('@/views/oauth/logout-confirm/index.vue'),
  meta: {
    title: '退出认证中心',
    requiresAuth: false,
  },
};

export default TENANT_LOGOUT_CONFIRM_ROUTE_DATA;
