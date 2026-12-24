import { computed, type ComputedRef } from 'vue';
import type { RouteRecordRaw } from 'vue-router';
import { useRoute, useRouter } from 'vue-router';
import appRoutes from '@/router/modules';
import usePermission from '@/hooks/permission';

/**
 * 顶部导航分组（信息架构的唯一事实来源）。
 *
 * <p>2026-10-11 重组：取消「应用安全」顶级分组——`AppIdentity` 归入「租户配置」并显示为「应用管理」，
 * `SecurityManagement` 归入顶级「平台管理」；原「平台运维」内部按功能重组为平台配置 / 安全设置 / 审计中心 /
 * 系统设置 / 运维中心五个子分组。路由路径保持不变，分组只通过投影影响菜单呈现。</p>
 */
export const NAVIGATION_GROUPS = [
  {
    name: 'WorkspaceConsole',
    path: '/__navigation/workspace-console',
    locale: 'menu.workspace_console',
    icon: 'icon-daily-management',
    iconType: 'iconfont',
    routes: [
      'Home',
      {
        routeName: 'OrgPermission',
        name: 'OrganizationManagementMenu',
        includedChildNames: ['OrganizationGroupManagement', 'OrganizationList'],
        locale: 'menu.organization_management',
        icon: 'icon-organization-management',
      },
      {
        routeName: 'OrgPermission',
        name: 'UserManagementMenu',
        includedChildNames: ['UserManagement', 'UserGroupManagement', 'PositionList', 'StationGroup', 'StationList'],
        locale: 'menu.user_management',
        icon: 'icon-user',
      },
      {
        routeName: 'OrgPermission',
        name: 'PermissionManagementMenu',
        includedChildNames: ['RoleGroupManagement', 'RoleManagement', 'MenuManagement'],
        locale: 'menu.permission_management',
        icon: 'icon-authority-management',
      },
      'EnterpriseManagement',
    ],
  },
  {
    name: 'TenantConsole',
    path: '/__navigation/tenant-console',
    locale: 'menu.tenant_console',
    icon: 'icon-tenant-config',
    iconType: 'iconfont',
    routes: [
      'TenantSettings',
      {
        routeName: 'AppIdentity',
        name: 'ApplicationManagementMenu',
        locale: 'menu.application_management',
        icon: 'icon-application-management',
      },
    ],
  },
  {
    name: 'PlatformManagementConsole',
    path: '/__navigation/platform-management-console',
    locale: 'menu.platform_ops_console',
    icon: 'icon-devops',
    iconType: 'iconfont',
    routes: [
      {
        routeName: 'PlatformManagement',
        name: 'PlatformConfigMenu',
        includedChildNames: [
          'PlatformTenantBootstrapTemplate',
          'PlatformOssStorage',
          'PlatformSigningKeys',
          'PlatformPasskeyRpConfig',
          'PlatformDataProtection',
          'PlatformApiResourceCatalog',
          'PlatformTenantInteractionFrontend',
          'PlatformFlow',
        ],
        locale: 'menu.platform_config',
        icon: 'icon-platform-management',
      },
      {
        routeName: 'SecurityManagement',
        name: 'SecuritySettingsMenu',
        locale: 'menu.security_management',
        icon: 'icon-security',
      },
      {
        routeName: 'AuditCenter',
        name: 'AuditCenterMenu',
        locale: 'menu.audit_center',
        icon: 'icon-log',
      },
      {
        routeName: 'PlatformManagement',
        name: 'SystemSettingsMenu',
        includedChildNames: ['ParameterManagement', 'DictManagement', 'AreaManagement', 'DatasourceManagement', 'CacheManagement'],
        locale: 'menu.system_management',
        icon: 'icon-settings',
      },
      {
        routeName: 'OpsCenter',
        name: 'OpsCenterMenu',
        locale: 'menu.ops_center',
        icon: 'icon-ops-center',
      },
    ],
  },
  {
    name: 'UserCenterConsole',
    path: '/__navigation/user-center',
    locale: 'menu.personal',
    icon: 'icon-user-center',
    iconType: 'iconfont',
    routes: ['personal'],
  },
] as const;

type RouteSelector =
  | string
  | {
      routeName: string;
      name?: string;
      includedChildNames?: readonly string[];
      excludedChildNames?: readonly string[];
      locale?: string;
      icon?: string;
    };

type RouteMap = Map<string, RouteRecordRaw>;

function resolveRoute(selector: RouteSelector, routeMap: RouteMap): RouteRecordRaw | undefined {
  if (typeof selector === 'string') {
    return routeMap.get(selector);
  }

  const route = routeMap.get(selector.routeName);
  if (!route) return undefined;

  const children = route.children?.filter((child) => {
    const childName = String(child.name);
    if (selector.includedChildNames) {
      return selector.includedChildNames.includes(childName);
    }
    if (selector.excludedChildNames) {
      return !selector.excludedChildNames.includes(childName);
    }
    return true;
  });

  return {
    ...route,
    ...(selector.name ? { name: selector.name } : {}),
    ...(children ? { children } : {}),
    meta: {
      ...route.meta,
      ...(selector.locale ? { locale: selector.locale } : {}),
      ...(selector.icon ? { icon: selector.icon } : {}),
    },
  } as RouteRecordRaw;
}

function collectRouteNames(routes: RouteRecordRaw[]): string[] {
  return routes.reduce<string[]>((names, route) => {
    const routeName = route.name === undefined ? [] : [String(route.name)];
    return [...names, ...routeName, ...(route.children ? collectRouteNames(route.children) : [])];
  }, []);
}

function hasVisibleRoute(route: RouteRecordRaw, accessRouter: ReturnType<typeof usePermission>['accessRouter']): boolean {
  if (route.meta?.hideInMenu === true || !accessRouter(route)) {
    return false;
  }
  return Boolean(route.component) || !route.children?.length || route.children.some((child) => hasVisibleRoute(child, accessRouter));
}

export function createMenuTree(routes: RouteRecordRaw[], accessRouter: ReturnType<typeof usePermission>['accessRouter']): RouteRecordRaw[] {
  return routes.reduce<RouteRecordRaw[]>((menuRoutes, route) => {
    if (!hasVisibleRoute(route, accessRouter)) {
      return menuRoutes;
    }
    const children = route.children ? createMenuTree(route.children, accessRouter) : undefined;
    menuRoutes.push({ ...route, ...(children ? { children } : {}) } as RouteRecordRaw);
    return menuRoutes;
  }, []);
}

function findFirstLeaf(routes: RouteRecordRaw[]): RouteRecordRaw | undefined {
  return routes.reduce<RouteRecordRaw | undefined>((result, route) => {
    if (result || route.meta?.hideInMenu === true) {
      return result;
    }
    if (!route.children?.length) {
      return route;
    }
    const child = findFirstLeaf(route.children);
    return child ?? (route.component ? route : undefined);
  }, undefined);
}

export interface NavigationState {
  topMenuRoutes: ComputedRef<RouteRecordRaw[]>;
  sideMenuRoutes: ComputedRef<RouteRecordRaw[]>;
  activeTopRoute: ComputedRef<RouteRecordRaw | undefined>;
  navigateToTopRoute: (route: RouteRecordRaw) => void;
}

export function useNavigation(): NavigationState {
  const route = useRoute();
  const router = useRouter();
  const permission = usePermission();
  const navigationProjections = computed(() => {
    const routeMap = new Map(appRoutes.map((item) => [String(item.name), item]));
    return NAVIGATION_GROUPS.reduce<{ menuRoute?: RouteRecordRaw; activeNames: string[] }[]>((projections, group) => {
      const selectedRoutes = group.routes
        .map((selector) => resolveRoute(selector, routeMap))
        .filter((item): item is RouteRecordRaw => item !== undefined);
      const children = createMenuTree(selectedRoutes, permission.accessRouter);
      projections.push({
        activeNames: collectRouteNames(selectedRoutes),
        ...(children.length
          ? {
              menuRoute: {
                path: group.path,
                name: group.name,
                children,
                meta: { locale: group.locale, icon: group.icon, iconType: group.iconType, requiresAuth: true },
              } as RouteRecordRaw,
            }
          : {}),
      });
      return projections;
    }, []);
  });
  const topMenuRoutes = computed(() =>
    navigationProjections.value.reduce<RouteRecordRaw[]>((groups, projection) => {
      return projection.menuRoute ? [...groups, projection.menuRoute] : groups;
    }, []),
  );
  const activeTopRoute = computed(() => {
    const matchedNames = route.matched.map((item) => String(item.name)).reverse();
    const activeName = matchedNames.find((name) => navigationProjections.value.some((projection) => projection.activeNames.includes(name)));
    if (!activeName) return undefined;
    return navigationProjections.value.find((projection) => projection.activeNames.includes(activeName))?.menuRoute;
  });
  const sideMenuRoutes = computed(() => {
    const active = activeTopRoute.value;
    return active?.children ? createMenuTree(active.children, permission.accessRouter) : [];
  });
  const navigateToTopRoute = (target: RouteRecordRaw) => {
    const firstLeaf = findFirstLeaf(target.children || []);
    const name = firstLeaf?.name ?? target.name;
    if (name !== undefined) {
      router.push({ name });
    }
  };
  return { topMenuRoutes, sideMenuRoutes, activeTopRoute, navigateToTopRoute };
}
