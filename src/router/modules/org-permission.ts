export default {
  path: 'org-permission',
  name: 'OrgPermission',
  meta: {
    locale: 'menu.org_permission',
    requiresAuth: true,
    icon: 'icon-organization-management',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      path: 'organization-group-management',
      name: 'OrganizationGroupManagement',
      component: () => import('@/views/daily-management/organization/organization-group-management/index.vue'),
      meta: {
        locale: 'menu.organization_management.organization_group_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'organization-list',
      name: 'OrganizationList',
      component: () => import('@/views/daily-management/organization/organization-management/index.vue'),
      meta: {
        locale: 'menu.organization_management.organization_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'user-management',
      name: 'UserManagement',
      component: () => import('@/views/daily-management/user/user-management/index.vue'),
      meta: {
        locale: 'menu.user_management.user_manage',
        requiresAuth: true,
        roles: ['admin'],
        // 用户列表包含查询区与长表格，Card 随内容增高，避免内容越过 Card 表面（反馈 #9）。
        autoHeight: true,
      },
    },
    {
      path: 'user-group-management',
      name: 'UserGroupManagement',
      component: () => import('@/views/daily-management/user/user-group-management/index.vue'),
      meta: {
        locale: 'menu.user_management.user_group_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'position-management',
      name: 'PositionList',
      component: () => import('@/views/daily-management/user/position-management/index.vue'),
      meta: {
        locale: 'menu.user_management.position_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'station-group-management',
      name: 'StationGroup',
      component: () => import('@/views/daily-management/user/station-group-management/index.vue'),
      meta: {
        locale: 'menu.user_management.station_group_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'station-management',
      name: 'StationList',
      component: () => import('@/views/daily-management/user/station-management/index.vue'),
      meta: {
        locale: 'menu.user_management.station_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'role-group-management',
      name: 'RoleGroupManagement',
      component: () => import('@/views/daily-management/permission/role-group-management/index.vue'),
      meta: {
        locale: 'menu.permission_management.role_group_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'role-management',
      name: 'RoleManagement',
      component: () => import('@/views/daily-management/permission/role-management/index.vue'),
      meta: {
        locale: 'menu.permission_management.role_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'menu-management',
      name: 'MenuManagement',
      component: () => import('@/views/daily-management/permission/menu-management/index.vue'),
      meta: {
        locale: 'menu.permission_management.menu_manage',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
  ],
};
