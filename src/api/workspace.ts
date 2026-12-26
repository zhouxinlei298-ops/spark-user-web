/**
 * 工作台管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import type {
  AuthAccessStats,
  AuthSecurityStats,
  EnterpriseStats,
  OrganizationStats,
  SecurityStats,
  SystemStats,
  WorkOrderStats,
  WorkspaceOverviewStats,
  WorkspaceStats,
  WorkspaceWelcomeStats,
} from '@/types/api';

export type {
  AuthAccessStats,
  AuthSecurityStats,
  EnterpriseStats,
  LoginTrend,
  OrganizationStats,
  SecurityStats,
  SystemStats,
  WorkOrderStats,
  WorkspaceOverviewStats,
  WorkspaceStats,
  WorkspaceWelcomeStats,
} from '@/types/api';

const api = {
  workspaceCount: '/admin/workspace/count',
  workspaceWelcome: '/admin/workspace/welcome',
  workspaceDashboard: '/admin/workspace/dashboard',
  workspaceOverview: '/admin/workspace/overview',
  workspaceAuthAccess: '/admin/workspace/auth-access',
  workspaceSecurity: '/admin/workspace/security',
  workspaceAuthSecurity: '/admin/workspace/auth-security',
  workspaceOrganization: '/admin/workspace/organization',
  workspaceEnterprise: '/admin/workspace/enterprise',
  workspaceWorkOrder: '/admin/workspace/work-order',
  workspaceSystem: '/admin/workspace/system',
};

export function workspaceCount() {
  return httpClient.get<WorkspaceStats>({ url: api.workspaceCount });
}

export function workspaceWelcome() {
  return httpClient.get<WorkspaceWelcomeStats>({ url: api.workspaceWelcome });
}

export function workspaceDashboard() {
  return httpClient.get<WorkspaceStats>({ url: api.workspaceDashboard });
}

export function workspaceOverview() {
  return httpClient.get<WorkspaceOverviewStats>({ url: api.workspaceOverview });
}

export function workspaceAuthAccess() {
  return httpClient.get<AuthAccessStats>({ url: api.workspaceAuthAccess });
}

export function workspaceSecurity() {
  return httpClient.get<SecurityStats>({ url: api.workspaceSecurity });
}

/** 认证与安全统计：今日授权事件按类型的数量，以及客户端密钥的到期状态。 */
export function workspaceAuthSecurity() {
  return httpClient.get<AuthSecurityStats>({ url: api.workspaceAuthSecurity });
}

export function workspaceOrganization() {
  return httpClient.get<OrganizationStats>({ url: api.workspaceOrganization });
}

export function workspaceEnterprise() {
  return httpClient.get<EnterpriseStats>({ url: api.workspaceEnterprise });
}

export function workspaceWorkOrder() {
  return httpClient.get<WorkOrderStats>({ url: api.workspaceWorkOrder });
}

export function workspaceSystem() {
  return httpClient.get<SystemStats>({ url: api.workspaceSystem });
}
