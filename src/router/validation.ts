import type { RouteRecordNameGeneric, RouteRecordRaw } from 'vue-router';

function normalizePath(path: string): string {
  const normalizedPath = path.replace(/\/{2,}/g, '/');
  return normalizedPath.length > 1 ? normalizedPath.replace(/\/$/, '') : normalizedPath;
}

function resolvePath(parentPath: string, routePath: string): string {
  if (routePath.startsWith('/')) {
    return normalizePath(routePath);
  }
  const normalizedParent = parentPath === '/' ? '' : parentPath;
  return normalizePath(`${normalizedParent}/${routePath}`);
}

export function validateRouteRecords(routes: RouteRecordRaw[]): void {
  const routeNames = new Map<RouteRecordNameGeneric, string>();
  const leafPaths = new Map<string, RouteRecordNameGeneric | undefined>();

  function visit(records: RouteRecordRaw[], parentPath = ''): void {
    records.forEach((route) => {
      const fullPath = resolvePath(parentPath, route.path);
      if (route.name !== undefined) {
        const existingPath = routeNames.get(route.name);
        if (existingPath !== undefined) {
          throw new Error(`Duplicate route name "${String(route.name)}": "${existingPath}" and "${fullPath}"`);
        }
        routeNames.set(route.name, fullPath);
      }

      if (route.children?.length) {
        visit(route.children, fullPath);
        return;
      }

      if (leafPaths.has(fullPath)) {
        throw new Error(`Duplicate leaf route path "${fullPath}": "${String(leafPaths.get(fullPath))}" and "${String(route.name)}"`);
      }
      leafPaths.set(fullPath, route.name);
    });
  }

  visit(routes);
}
