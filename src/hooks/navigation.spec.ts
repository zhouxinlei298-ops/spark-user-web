import { describe, expect, it, vi } from 'vitest';

import { NAVIGATION_GROUPS } from './navigation';

// 只测信息架构常量：路由模块会级联加载视图组件（含 UI 组件库），在单测环境里没有意义。
vi.mock('@/router/modules', () => ({ default: [] }));
vi.mock('@/hooks/permission', () => ({ default: () => ({ accessRouter: () => true }) }));

/**
 * 顶部导航信息架构回归测试（2026-10-11 重组）。
 *
 * <p>只断言分组骨架与归属，不渲染组件：任何"把顶级应用安全组加回来""应用管理离开租户配置"
 * "安全设置离开平台管理"的改动都会在这里变红。</p>
 */
describe('top navigation information architecture', () => {
  const groupLocales = NAVIGATION_GROUPS.map((group) => group.locale);

  it('keeps four top-level consoles without the legacy apps-and-security group', () => {
    expect(groupLocales).toEqual(['menu.workspace_console', 'menu.tenant_console', 'menu.platform_ops_console', 'menu.personal']);
    expect(groupLocales).not.toContain('menu.app_security_console');
  });

  it('homes the application management menu under the tenant console', () => {
    const tenantConsole = NAVIGATION_GROUPS.find((group) => group.name === 'TenantConsole');

    expect(tenantConsole?.routes).toContain('TenantSettings');
    expect(tenantConsole?.routes).toContainEqual(
      expect.objectContaining({ routeName: 'AppIdentity', locale: 'menu.application_management' }),
    );
  });

  it('regroups the platform console into functional submenus', () => {
    const platformConsole = NAVIGATION_GROUPS.find((group) => group.name === 'PlatformManagementConsole');
    const routes = platformConsole?.routes ?? [];

    expect(platformConsole?.path).toBe('/__navigation/platform-management-console');
    expect(routes.map((route) => (typeof route === 'string' ? route : route.locale))).toEqual([
      'menu.platform_config',
      'menu.security_management',
      'menu.audit_center',
      'menu.system_management',
      'menu.ops_center',
    ]);
    // 平台配置与系统设置是同一路由模块的两个投影，且不重不漏地覆盖其子菜单。
    const projections = routes.filter((route) => typeof route !== 'string');
    const platformChildren = projections
      .filter((route) => typeof route !== 'string' && route.routeName === 'PlatformManagement')
      .flatMap((route) => (typeof route === 'string' ? [] : (route.includedChildNames ?? [])));
    expect(platformChildren).toEqual([
      'PlatformTenantBootstrapTemplate',
      'PlatformOssStorage',
      'PlatformSigningKeys',
      'PlatformPasskeyRpConfig',
      'PlatformDataProtection',
      'PlatformApiResourceCatalog',
      'PlatformTenantInteractionFrontend',
      'PlatformFlow',
      'ParameterManagement',
      'DictManagement',
      'AreaManagement',
      'DatasourceManagement',
      'CacheManagement',
    ]);
    expect(new Set(platformChildren).size).toBe(platformChildren.length);
  });

  it('routes the security audit outbox page through the audit center module', async () => {
    // 页面迁入审计中心后，菜单项随 AuditCenter 模块出现在「审计中心」子分组下。
    const auditCenterSource = await import('node:fs').then((fs) => fs.readFileSync('src/router/modules/audit-center.ts', 'utf8'));
    const platformSource = await import('node:fs').then((fs) => fs.readFileSync('src/router/modules/platform-management.ts', 'utf8'));

    expect(auditCenterSource).toContain("path: 'security-audit-outbox'");
    expect(auditCenterSource).toContain('@/views/platform-management/audit/security-audit-outbox/index.vue');
    expect(platformSource).not.toContain("path: 'security-audit-outbox'");
  });
});
