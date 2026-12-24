/**
 * 用户管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type { TenantEmailConfigRequest, TenantEmailConfigView, TenantSsoPolicyRequest, TenantSsoPolicyView } from '@/types/api';

export type { TenantEmailConfigRequest, TenantEmailConfigView, TenantSsoPolicyRequest, TenantSsoPolicyView } from '@/types/api';

export interface TenantOssBindingOption {
  serviceCode: string;
  purpose: string;
  configId: string;
  configName: string;
  writeEnabled: boolean;
  fileFormats: string;
  targetId: string;
  targetName: string;
  tenantScope: 'ALL' | 'SELECTED';
}

export interface TenantOssBootstrapOptions {
  platformDefaults: TenantOssBindingOption[];
  selectableBindings: TenantOssBindingOption[];
}

export interface TenantBootstrapApplication {
  appType: string;
  appName?: string;
  appUrl: string;
  describe?: string;
  redirectUri: string;
  logoutRedirectUri: string;
}

export interface TenantBootstrapTemplate {
  templateCode: string;
  templateName: string;
  fieldCount: number;
}

export interface TenantBootstrapDefault {
  adminUsername: string;
  applications: TenantBootstrapApplication[];
  templates: TenantBootstrapTemplate[];
  roleGroupCount: number;
  organizationGroupCount: number;
  stationGroupCount: number;
}

export interface TenantBootstrapPreview {
  tenantId?: string;
  tenantName: string;
  adminUsername: string;
  applications: TenantBootstrapApplication[];
  templates: TenantBootstrapTemplate[];
  roleCount: number;
  ossEnabled: boolean;
}

const api = {
  page: '/admin/tenant/page',
  getByTenantId: '/admin/tenant/getByTenantId',
  contextTenant: '/bff/context-tenant',
  list: '/admin/tenant/list',
  update: '/admin/tenant/update',
  delete: '/admin/tenant/delete',
  emailConfigList: '/admin/platform/tenant-email-config/list',
  emailConfigSave: '/admin/platform/tenant-email-config/save',
  emailConfigUpdate: '/admin/platform/tenant-email-config/update',
  emailConfigDelete: '/admin/platform/tenant-email-config/delete',
  ssoPolicyList: '/admin/platform/tenant-sso-policy/list',
  ssoPolicySave: '/admin/platform/tenant-sso-policy/save',
  ssoPolicyUpdate: '/admin/platform/tenant-sso-policy/update',
  ssoPolicyDelete: '/admin/platform/tenant-sso-policy/delete',
};

export function list() {
  return httpClient.post<any>({ url: api.list, data: {} });
}

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function getByTenantId(param: any) {
  return httpClient.get<any>({ url: api.getByTenantId, params: param });
}

/** 查询服务端 BFF 当前切换的租户，不使用个人身份租户或前端传入 tenantId。 */
export function getContextTenant() {
  return httpClient.get<any>({ url: api.contextTenant });
}

export function getOssBootstrapOptions() {
  return httpClient.get<TenantOssBootstrapOptions>({ url: '/admin/tenant/bootstrap/oss-options' });
}

export function getBootstrapDefault() {
  return httpClient.get<TenantBootstrapDefault>({ url: '/admin/tenant/bootstrap/default' });
}

export function previewBootstrap(data: Record<string, any>, idempotencyKey: string) {
  // 预览与提交共享同一 Idempotency-Key：后端据其派生应用分支幂等键（DTO 字段 @JsonIgnore，只由 header 注入）。
  return httpClient.post<TenantBootstrapPreview>({
    url: '/admin/tenant/bootstrap/preview',
    data,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

export function bootstrapTenant(data: Record<string, any>, idempotencyKey: string) {
  return httpClient.post<boolean>({
    url: '/admin/tenant/bootstrap',
    data,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
export function listTenantEmailConfigs() {
  return httpClient.post<TenantEmailConfigView[]>({ url: api.emailConfigList, data: {} });
}

export function saveTenantEmailConfig(data: TenantEmailConfigRequest) {
  return httpClient.post<boolean>({ url: api.emailConfigSave, data });
}

export function updateTenantEmailConfig(data: TenantEmailConfigRequest) {
  return httpClient.post<boolean>({ url: api.emailConfigUpdate, data });
}

export function deleteTenantEmailConfig(id: number) {
  return httpClient.delete<boolean>({ url: api.emailConfigDelete, params: { id } });
}

export function listTenantSsoPolicies() {
  return httpClient.post<TenantSsoPolicyView[]>({ url: api.ssoPolicyList, data: {} });
}

export function saveTenantSsoPolicy(data: TenantSsoPolicyRequest) {
  return httpClient.post<boolean>({ url: api.ssoPolicySave, data });
}

export function updateTenantSsoPolicy(data: TenantSsoPolicyRequest) {
  return httpClient.post<boolean>({ url: api.ssoPolicyUpdate, data });
}

export function deleteTenantSsoPolicy(id: number) {
  return httpClient.delete<boolean>({ url: api.ssoPolicyDelete, params: { id } });
}

/** 查询当前激活的租户初始化模板（平台级配置；未配置时返回内置契约占位）。 */
/** 租户初始化模板管理视图。 */
export interface TenantBootstrapTemplateManage {
  templateCode: string;
  templateName?: string;
  content: string;
  status: boolean;
  version: number;
  updatedAt?: string;
}

export function getBootstrapTemplate() {
  return httpClient.get<TenantBootstrapTemplateManage>({ url: '/admin/tenant/bootstrap-template' });
}

/** 更新租户初始化模板：内容经引导契约校验，校验失败拒绝保存。 */
export function updateBootstrapTemplate(data: TenantBootstrapTemplateManage) {
  return httpClient.put<boolean>({ url: '/admin/tenant/bootstrap-template', data });
}
