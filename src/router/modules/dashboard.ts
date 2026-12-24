import type { RouteRecordRaw } from 'vue-router';
import { HOME_ROUTE_NAME } from '@/router/constants';

export default {
  path: '/',
  name: HOME_ROUTE_NAME,
  component: () => import('@/views/daily-management/dashboard/workplace/index.vue'),
  meta: {
    locale: 'menu.home',
    requiresAuth: true,
    icon: 'icon-home',
    iconType: 'iconfont' as const,
    roles: ['admin'],
    hideInMenu: false,
    layout: 'baseLayout',
    fullWidth: false,
  },
  children: [
    {
      path: 'welcome',
      name: 'WelcomeRedirect',
      redirect: { name: HOME_ROUTE_NAME },
      meta: { hideInMenu: true },
    },
    {
      path: 'dashboard',
      name: 'DashboardRedirect',
      redirect: { name: HOME_ROUTE_NAME },
      meta: { hideInMenu: true },
    },
  ],
} satisfies RouteRecordRaw;
