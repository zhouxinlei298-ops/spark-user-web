export default {
  path: 'security',
  name: 'SecurityManagement',
  meta: {
    locale: 'menu.security_management',
    requiresAuth: true,
    icon: 'icon-security',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      // 三个同组件路由（密码安全/风险密码/风险名单）收敛为一个入口，保留风险密码
      path: 'password-block-management',
      name: 'PasswordBlockManagement',
      component: () => import('@/views/platform-management/security/password-block/index.vue'),
      meta: { locale: 'menu.security_management.password_block', requiresAuth: true, roles: ['admin'] },
    },
  ],
};
