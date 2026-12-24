import type { RouteRecordRaw } from 'vue-router';

export default {
  path: 'audit-center',
  name: 'AuditCenter',
  meta: {
    locale: 'menu.audit_center',
    requiresAuth: true,
    icon: 'icon-log',
    iconType: 'iconfont' as const,
    roles: ['admin'],
  },
  children: [
    {
      path: 'iam-observability-events',
      name: 'IamObservabilityEventAudit',
      component: () => import('@/views/platform-management/audit/iam-observability-event/index.vue'),
      meta: { locale: 'menu.audit_center.iam_observability_event', requiresAuth: true, roles: ['admin'], layout: 'baseLayout' },
    },
    {
      path: 'login-log-management',
      name: 'LoginLogManagement',
      component: () => import('@/views/platform-management/audit/log-management/login-log-management/index.vue'),
      meta: { locale: 'menu.audit_center.login_log', requiresAuth: true, roles: ['admin'] },
    },
    {
      path: 'operate-log-management',
      name: 'OperateLogManagement',
      component: () => import('@/views/platform-management/audit/operate-log/index.vue'),
      meta: { locale: 'menu.audit_center.operate_log', requiresAuth: true, roles: ['admin'] },
    },
    {
      path: 'resolution-audit',
      name: 'ResolutionAudit',
      component: () => import('@/views/platform-management/audit/resolution-audit/index.vue'),
      meta: { locale: 'menu.audit_center.resolution_audit', requiresAuth: true, roles: ['admin'] },
    },
    {
      path: 'protected-field-reveal',
      name: 'ProtectedFieldRevealAudit',
      component: () => import('@/views/platform-management/audit/protected-field-reveal-audit/index.vue'),
      meta: {
        locale: 'menu.audit_center.protected_field_reveal_audit',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      // 2026-10-11 功能重组：安全审计投递队列属审计域，从 /platform/security-audit-outbox 迁入审计中心
      // （旧路径保留 legacy 重定向）。路由名保持不变，避免引用它的地方另行调整。
      path: 'security-audit-outbox',
      name: 'PlatformSecurityAuditOutbox',
      component: () => import('@/views/platform-management/audit/security-audit-outbox/index.vue'),
      meta: {
        locale: 'menu.platform_management.security_audit_outbox',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
  ],
} satisfies RouteRecordRaw;
