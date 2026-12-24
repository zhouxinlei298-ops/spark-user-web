import type { RouteRecordRaw } from 'vue-router';
import { REDIRECT_ROUTE_NAME } from '@/router/constants';

export const DEFAULT_LAYOUT = () => import('@/layout/global-layout.vue');

export const REDIRECT_MAIN: RouteRecordRaw = {
  path: '/redirect',
  name: 'redirectWrapper',
  component: DEFAULT_LAYOUT,
  meta: {
    requiresAuth: true,
    hideInMenu: true,
  },
  children: [
    {
      path: '/redirect/:path(.*)',
      name: REDIRECT_ROUTE_NAME,
      component: () => import('@/views/redirect/index.vue'),
      meta: {
        requiresAuth: true,
        hideInMenu: true,
      },
    },
  ],
};

export const NOT_FOUND_ROUTE: RouteRecordRaw = {
  path: '/:pathMatch(.*)*',
  name: 'notFound',
  component: () => import('@/views/exception/404/index.vue'),
  meta: {
    requiresAuth: false,
  },
};

export const UNAUTHORIZED_ERROR_ROUTE: RouteRecordRaw = {
  path: '/401',
  name: '401',
  component: () => import('@/views/exception/401/index.vue'),
  meta: {
    requiresAuth: false,
  },
};

export const INTERNAL_SERVER_ERROR_ROUTE: RouteRecordRaw = {
  path: '/500',
  name: '500',
  component: () => import('@/views/exception/500/index.vue'),
  meta: {
    requiresAuth: false,
  },
};

export const FLOW_VIEWER_ROUTE: RouteRecordRaw = {
  path: '/flow-management/flow-viewer',
  name: 'FlowViewer',
  component: () => import('@/views/flow/flow-viewer/index.vue'),
  meta: {
    requiresAuth: true,
    hideInMenu: true,
    roles: ['admin'],
  },
};

export const FORBIDDEN_ERROR_ROUTE: RouteRecordRaw = {
  path: '/403',
  name: '403',
  component: () => import('@/views/exception/403/index.vue'),
  meta: {
    requiresAuth: false,
  },
};
