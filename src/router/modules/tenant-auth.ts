import type { RouteRecordRaw } from 'vue-router';

import { TENANT_LOGOUT_CONFIRM_ROUTE_DATA } from './tenant-logout-confirm';

const tenantAuthChildren: RouteRecordRaw[] = [
  {
    path: 'login',
    name: 'TenantAuthLogin',
    component: () => import('@/views/oauth/login/index.vue'),
    meta: { title: '登录', requiresAuth: false },
  },
  {
    path: 'register',
    name: 'TenantAuthRegister',
    component: () => import('@/views/oauth/register/index.vue'),
    meta: { title: '注册', requiresAuth: false },
  },
  {
    path: 'forgot-password',
    name: 'TenantAuthForgotPassword',
    component: () => import('@/views/oauth/forgot-password/index.vue'),
    meta: { title: '找回密码', requiresAuth: false },
  },
  {
    path: 'consent',
    name: 'TenantAuthConsent',
    component: () => import('@/views/oauth/authorize/index.vue'),
    meta: { title: '确认授权', requiresAuth: false },
  },
  {
    path: 'verification',
    name: 'TenantAuthVerification',
    component: () => import('@/views/oauth/verification/index.vue'),
    meta: { title: '安全验证', requiresAuth: false },
  },
  TENANT_LOGOUT_CONFIRM_ROUTE_DATA,
];

export default {
  path: '/tenant/:tenant/auth',
  meta: { requiresAuth: false },
  children: tenantAuthChildren,
} as RouteRecordRaw;
