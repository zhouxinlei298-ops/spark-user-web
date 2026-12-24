import { describe, expect, it } from 'vitest';
import type { RouteRecordRaw } from 'vue-router';
import appRoutes from '@/router/modules';

/** 展平路由表（含子路由），用于对整张表做约束断言 */
function flattenRoutes(routes: RouteRecordRaw[]): RouteRecordRaw[] {
  return routes.flatMap((route) => [route, ...(route.children ? flattenRoutes(route.children) : [])]);
}

// 刻意不依赖 RouteMeta 的类型声明：类型被绕过或声明被改时，路由数据本身仍是防线
const layoutOf = (route: RouteRecordRaw) => (route.meta as Record<string, unknown>).layout;

describe('内容区布局（detail-layout 已并入 page-layout）', () => {
  it('路由表只使用 pageLayout / baseLayout 两种布局键，不再出现已移除的 detailLayout', () => {
    const layouts = flattenRoutes(appRoutes)
      .map(layoutOf)
      .filter((layout): layout is string => layout !== undefined);
    expect(layouts.every((layout) => layout === 'pageLayout' || layout === 'baseLayout')).toBe(true);
  });

  it('应用详情页由 page-layout 承接：随内容增高，「返回」指向应用列表', () => {
    const detail = flattenRoutes(appRoutes).find((route) => route.name === 'ApplicationDetail');
    expect(detail?.meta?.autoHeight).toBe(true);
    expect(detail?.meta?.backTo).toEqual({ name: 'ApplicationManagement' });
    expect(flattenRoutes(appRoutes).find((route) => route.name === 'ApplicationManagement')?.path).toBe('application-management');
  });
});
