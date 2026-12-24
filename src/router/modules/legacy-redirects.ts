import type { RouteLocation, RouteRecordRaw } from 'vue-router';

// 重定向记录不在侧边栏显示
const meta = { hideInMenu: true };

// 将剩余路径段拼接到新前缀，无剩余段时返回空串
const rest = (to: RouteLocation): string => {
  const r = to.params.rest;
  if (!r) return '';
  return `/${Array.isArray(r) ? r.join('/') : (r as string)}`;
};

// 路由重组后的旧 URL 兜底重定向，避免书签失效
const legacyRedirects: RouteRecordRaw[] = [
  // Task 9：identity-source / 社交租户配置 / 租户 Flow 已迁入 tenant-settings
  { path: 'identity-source/:pathMatch(.*)*', redirect: '/tenant-settings/identity-sources', meta },
  { path: 'social-login/tenant-configs', redirect: '/tenant-settings/identity-sources', meta },
  { path: 'flow-management/tenant-flow', redirect: '/tenant-settings/flows', meta },
  { path: 'tenant-settings/audit', redirect: '/audit-center/operate-log-management', meta },
  { path: 'platform/tenant-management', redirect: '/tenant-settings/tenant-management', meta },
  // 2026-10-11 信息架构重组：安全审计 Outbox 从平台管理迁入审计中心。
  // 无租户公共页改名（/oauth/error、/oauth/logout-confirm → /auth/*）刻意不留重定向：只认新路径。
  { path: 'platform/security-audit-outbox', redirect: '/audit-center/security-audit-outbox', meta },
  { path: 'platform/enterprise-management', redirect: '/enterprise-management/list', meta },
  // Task 10：模块合并到新的信息架构容器
  { path: 'organization/:rest(.*)?', redirect: (to) => `/org-permission${rest(to)}`, meta },
  { path: 'user-center/:rest(.*)?', redirect: (to) => `/org-permission${rest(to)}`, meta },
  { path: 'permission/:rest(.*)?', redirect: (to) => `/org-permission${rest(to)}`, meta },
  { path: 'application/:rest(.*)?', redirect: (to) => `/app-identity${rest(to)}`, meta },
  { path: 'social-login/providers', redirect: '/app-identity/providers', meta },
  { path: 'security-audit/iam-observability-events', redirect: '/audit-center/iam-observability-events', meta },
  { path: 'security-audit/login-log-management', redirect: '/audit-center/login-log-management', meta },
  { path: 'security-audit/operate-log-management', redirect: '/audit-center/operate-log-management', meta },
  { path: 'security-audit/resolution-audit', redirect: '/audit-center/resolution-audit', meta },
  { path: 'security-audit/:rest(.*)?', redirect: (to) => `/security${rest(to)}`, meta },
  { path: 'security/:rest(.*)?', redirect: (to) => `/security${rest(to)}`, meta },
  { path: 'log/:rest(.*)?', redirect: (to) => `/audit-center${rest(to)}`, meta },
  { path: 'enterprise/:rest(.*)?', redirect: '/enterprise-management/list', meta },
  { path: 'system/:rest(.*)?', redirect: (to) => `/platform${rest(to)}`, meta },
  { path: 'flow-management/platform-flow', redirect: '/platform/platform-flow', meta },
  { path: 'flow-management/resolution-audit', redirect: '/audit-center/resolution-audit', meta },
  { path: 'flow-management/event-outbox', redirect: '/ops-center/event-outbox', meta },
  { path: 'work-order-management/:rest(.*)?', redirect: (to) => `/ops-center${rest(to)}`, meta },
  // 缓存管理从「平台管理→系统设置」迁入「运维中心」
  { path: 'platform/cache-management', redirect: '/ops-center/cache-management', meta },
];

export default legacyRedirects;
