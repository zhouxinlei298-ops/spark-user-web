export default {
  path: 'app-identity',
  name: 'AppIdentity',
  meta: {
    locale: 'menu.app_identity',
    requiresAuth: true,
    icon: 'icon-application-management',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      path: 'application-management',
      name: 'ApplicationManagement',
      component: () => import('@/views/tenant-config/application/application-list/index.vue'),
      meta: {
        locale: 'menu.application_management.application_manage',
        requiresAuth: true,
        roles: ['admin'],
        // 应用列表包含查询区与长表格；固定高度 Card 会让多行表格和分页越出卡片底部。
        // 按既有长内容页约定随内容增高，由外层 .sp-layout__container 统一滚动。
        autoHeight: true,
      },
    },
    {
      path: 'oauth-scope-catalog',
      name: 'OauthScopeCatalog',
      component: () => import('@/views/tenant-config/application/oauth-scope-list/index.vue'),
      meta: {
        locale: 'menu.application_management.oauth_scope_catalog',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'application-management/:appId/detail',
      name: 'ApplicationDetail',
      component: () => import('@/views/tenant-config/application/application-detail/index.vue'),
      meta: {
        locale: '应用详情',
        requiresAuth: true,
        hideInMenu: true,
        roles: ['admin'],
        // 「返回」由 page-layout 按 backTo 渲染；详情内容不定高，Card 随内容增高（原 detail-layout 的行为）
        backTo: { name: 'ApplicationManagement' },
        autoHeight: true,
      },
    },
    {
      path: 'providers',
      name: 'SocialProviderDirectory',
      component: () => import('@/views/tenant-config/social/provider-directory/index.vue'),
      meta: {
        locale: 'menu.social_login_management.provider_directory',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'ApplicationManagement' },
      },
    },
  ],
};
