export default {
  path: 'ops-center',
  name: 'OpsCenter',
  meta: {
    locale: 'menu.ops_center',
    requiresAuth: true,
    icon: 'icon-ops-center',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      path: 'work-order-list',
      name: 'WorkOrderList',
      component: () => import('@/views/platform-management/ops/work-order/work-order-list/index.vue'),
      meta: {
        locale: 'menu.work_order_management.work_order_list',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'work-order-template-list',
      name: 'WorkOrderTemplateList',
      component: () => import('@/views/platform-management/ops/work-order/work-order-template-list/index.vue'),
      meta: {
        locale: 'menu.work_order_management.work_order_template_list',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'event-outbox',
      name: 'EventOutbox',
      component: () => import('@/views/platform-management/ops/event-outbox/index.vue'),
      meta: {
        locale: 'menu.flow_management.event_outbox',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'config-drift',
      name: 'ClientConfigDrift',
      component: () => import('@/views/platform-management/ops/config-drift/index.vue'),
      meta: {
        locale: 'menu.ops_center.config_drift',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'cache-management',
      name: 'CacheManagement',
      component: () => import('@/views/platform-management/system/cache-management/index.vue'),
      meta: {
        locale: 'menu.ops_center.cache_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
  ],
};
