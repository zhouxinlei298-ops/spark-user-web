export default {
  path: 'enterprise-management',
  name: 'EnterpriseManagement',
  redirect: { name: 'EnterpriseList' },
  meta: {
    locale: 'menu.enterprise_center',
    requiresAuth: true,
    icon: 'icon-enterprise',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      path: 'list',
      name: 'EnterpriseList',
      component: () => import('@/views/daily-management/enterprise/enterprise-list/index.vue'),
      meta: {
        locale: 'menu.enterprise_center.enterprise_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
  ],
};
