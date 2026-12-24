export default {
  path: 'personal',
  name: 'personal',
  component: () => import('@/views/personal/index.vue'),
  meta: {
    locale: 'menu.personal',
    icon: 'icon-user-center',
    iconType: 'iconfont' as const,
    requiresAuth: true,
    hideInMenu: false,
  },
  children: [
    {
      path: 'setting',
      name: 'setting',
      component: () => import('@/views/personal/setting/index.vue'),
      meta: {
        locale: 'menu.personal.setting',
        requiresAuth: true,
        hideInMenu: false,
        roles: ['admin'],
        // 个人设置整页内容较长，Card 随内容增高，避免内容越过 Card 表面（反馈 #7）。
        autoHeight: true,
      },
    },
  ],
};
