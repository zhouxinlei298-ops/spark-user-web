export default {
  path: 'tenant-settings',
  name: 'TenantSettings',
  redirect: { name: 'TenantSettingsOverview' },
  meta: {
    locale: 'menu.tenant_settings',
    requiresAuth: true,
    icon: 'icon-tenant-setting',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      path: 'overview',
      name: 'TenantSettingsOverview',
      component: () => import('@/views/tenant-config/settings/overview/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.overview',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'tenant-management',
      name: 'TenantManagement',
      component: () => import('@/views/tenant-config/settings/tenant-management/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.tenant_management',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'email',
      name: 'TenantSettingsEmail',
      component: () => import('@/views/tenant-config/settings/email/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.email',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'TenantSettingsOverview' },
      },
    },
    {
      path: 'sso',
      name: 'TenantSettingsSso',
      component: () => import('@/views/tenant-config/settings/sso/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.sso',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'TenantSettingsOverview' },
      },
    },
    {
      path: 'login',
      name: 'TenantSettingsLogin',
      component: () => import('@/views/tenant-config/settings/login/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.login',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'TenantSettingsOverview' },
      },
    },
    {
      path: 'appearance',
      name: 'TenantSettingsAppearance',
      component: () => import('@/views/tenant-config/settings/appearance/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.appearance',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'TenantSettingsOverview' },
      },
    },
    {
      path: 'appearance/preview/:page(login|consent|mfa|register|forgotPassword)',
      name: 'TenantSettingsAppearancePreview',
      component: () => import('@/views/tenant-config/settings/appearance/preview.vue'),
      meta: {
        locale: 'menu.tenant_settings.appearance',
        requiresAuth: true,
        roles: ['admin'],
        hideInMenu: true,
      },
    },
    {
      path: 'identity-sources',
      name: 'TenantSettingsIdentitySources',
      component: () => import('@/views/tenant-config/settings/identity-sources/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.identity_sources',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'TenantSettingsOverview' },
      },
    },
    {
      path: 'flows',
      name: 'TenantSettingsFlows',
      component: () => import('@/views/tenant-config/settings/flows/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.flows',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'TenantSettingsOverview' },
      },
    },
    {
      path: 'templates',
      name: 'TenantSettingsTemplates',
      component: () => import('@/views/tenant-config/settings/templates/index.vue'),
      meta: {
        locale: 'menu.tenant_settings.templates',
        requiresAuth: true,
        roles: ['admin'],
        backTo: { name: 'TenantSettingsOverview' },
      },
    },
  ],
};
