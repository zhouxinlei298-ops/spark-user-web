import type { RouteRecordRaw } from 'vue-router';
import tenantInteractionFrontend from './tenant-interaction-frontend';

export default {
  path: 'platform',
  name: 'PlatformManagement',
  meta: {
    locale: 'menu.platform_management',
    requiresAuth: true,
    icon: 'icon-platform-management',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      path: 'oss-storage',
      name: 'PlatformOssStorage',
      component: () => import('@/views/platform-management/config/oss-storage/index.vue'),

      meta: { locale: 'menu.platform_management.oss_storage', requiresAuth: true, roles: ['admin'] },
    },
    {
      path: 'platform-flow',
      name: 'PlatformFlow',
      component: () => import('@/views/flow/platform-flow/index.vue'),
      meta: {
        locale: 'menu.flow_management.platform_flow',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'tenant-bootstrap-template',
      name: 'PlatformTenantBootstrapTemplate',
      component: () => import('@/views/platform-management/config/tenant-bootstrap-template/index.vue'),
      meta: {
        locale: 'menu.platform_management.tenant_bootstrap_template',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'signing-keys',
      name: 'PlatformSigningKeys',
      component: () => import('@/views/platform-management/config/signing-key/index.vue'),
      meta: {
        locale: 'menu.platform_management.signing_keys',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'api-resource-catalog',
      name: 'PlatformApiResourceCatalog',
      component: () => import('@/views/platform-management/config/api-resource-catalog/index.vue'),
      meta: {
        locale: 'menu.platform_management.api_resource_catalog',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'passkey-rp-config',
      name: 'PlatformPasskeyRpConfig',
      component: () => import('@/views/platform-management/config/passkey-rp-config/index.vue'),
      meta: {
        locale: 'menu.platform_management.passkey_rp_config',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'data-protection',
      name: 'PlatformDataProtection',
      component: () => import('@/views/platform-management/config/data-protection/index.vue'),
      meta: {
        locale: 'menu.platform_management.data_protection',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    tenantInteractionFrontend,
    {
      path: 'dict-management',
      name: 'DictManagement',
      component: () => import('@/views/platform-management/system/dict-management/index.vue'),
      meta: {
        locale: 'menu.system_management.dict_manage',
        requiresAuth: true,
        roles: ['admin'],
        layout: 'baseLayout',
      },
    },
    {
      path: 'area-management',
      name: 'AreaManagement',
      component: () => import('@/views/platform-management/system/area-management/index.vue'),
      meta: {
        locale: 'menu.system_management.area_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    // 模板管理已迁入 tenant-settings/templates
    { path: 'template-management', redirect: '/tenant-settings/templates', meta: { hideInMenu: true } },
    {
      path: 'datasource-management',
      name: 'DatasourceManagement',
      component: () => import('@/views/platform-management/system/datasource-management/index.vue'),
      meta: {
        locale: 'menu.system_management.datasource_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'parameter-management',
      name: 'ParameterManagement',
      component: () => import('@/views/platform-management/system/parameter-management/index.vue'),
      meta: {
        locale: 'menu.system_management.parameter_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
  ],
} satisfies RouteRecordRaw;
