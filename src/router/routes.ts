import type { RouteRecordRaw } from 'vue-router';
import { DEFAULT_ROUTE_NAME } from '@/router/constants';
import {
  DEFAULT_LAYOUT,
  FLOW_VIEWER_ROUTE,
  FORBIDDEN_ERROR_ROUTE,
  INTERNAL_SERVER_ERROR_ROUTE,
  NOT_FOUND_ROUTE,
  REDIRECT_MAIN,
  UNAUTHORIZED_ERROR_ROUTE,
} from '@/router/base';
import { resolveAppearanceTenant } from '@/config/tenant-auth.config';
import { LOGIN_ROUTE_DATA } from './modules/login';
import { AUTH_LOGOUT_CONFIRM_ROUTE_DATA } from './modules/auth-logout-confirm';
import authError from './modules/auth-error';
import tenantAuth from './modules/tenant-auth';
import appRoutes from './modules';

export const PUBLIC_ROUTES: RouteRecordRaw[] = [
  LOGIN_ROUTE_DATA,
  AUTH_LOGOUT_CONFIRM_ROUTE_DATA,
  authError,
  tenantAuth,
  {
    path: '/signed-out',
    name: 'signed-out',
    component: () => import('@/views/signed-out/index.vue'),
    meta: { requiresAuth: false, title: '已离开管理后台' },
  },
  {
    path: '/tenant/:tenant/signed-out',
    name: 'TenantSignedOut',
    component: () => import('@/views/signed-out/index.vue'),
    meta: { requiresAuth: false, title: '已离开管理后台' },
    // 展示租户只影响品牌：非法 slug（含路径穿越/空白）回中性页，避免"看起来像某个租户"。
    beforeEnter: (to) => {
      const tenant = typeof to.params.tenant === 'string' ? to.params.tenant : '';
      return resolveAppearanceTenant(tenant, '') ? true : { path: '/signed-out', replace: true };
    },
  },
];

export const APP_ROOT_ROUTE: RouteRecordRaw = {
  name: DEFAULT_ROUTE_NAME,
  path: '/',
  component: DEFAULT_LAYOUT,
  children: appRoutes,
};

export const PROTECTED_ROUTES: RouteRecordRaw[] = [FLOW_VIEWER_ROUTE, APP_ROOT_ROUTE, REDIRECT_MAIN];

export const ERROR_ROUTES: RouteRecordRaw[] = [
  UNAUTHORIZED_ERROR_ROUTE,
  INTERNAL_SERVER_ERROR_ROUTE,
  FORBIDDEN_ERROR_ROUTE,
  NOT_FOUND_ROUTE,
];

export const routes: RouteRecordRaw[] = [...PUBLIC_ROUTES, ...PROTECTED_ROUTES, ...ERROR_ROUTES];
