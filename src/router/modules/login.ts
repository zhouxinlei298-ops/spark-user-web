import type { RouteRecordRaw } from 'vue-router';

export const LOGIN_ROUTE_DATA: RouteRecordRaw = {
  path: '/login',
  redirect: '/',
  meta: {
    title: '',
    requiresAuth: false,
  },
};
