import type { RouteRecordRaw } from 'vue-router';

const tenantInteractionFrontendRoute: RouteRecordRaw = {
  path: 'tenant-interaction-frontend',
  name: 'PlatformTenantInteractionFrontend',
  component: () => import('@/views/platform-management/config/tenant-interaction-frontend/index.vue'),
  meta: {
    locale: 'menu.platform_management.tenant_interaction_frontend',
    requiresAuth: true,
    roles: ['admin'],
  },
};

export default tenantInteractionFrontendRoute;
