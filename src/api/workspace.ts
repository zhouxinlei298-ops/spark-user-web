/**
 * 工作台管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import type {
  AuthAccessStats,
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
