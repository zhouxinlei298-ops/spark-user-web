/**
 * 用户管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type {
  ApplicationEndpointView,
  ApplicationAuthAttemptQuery,
  ApplicationAuthAttemptView,
  ApplicationClientPolicyRequest,
  ApplicationClientPolicyView,
  ApplicationClientScopeRequest,
  ApplicationClientScopeView,
  ApplicationClientSecretIssueRequest,
  ApplicationClientSecretIssueResult,
  ApplicationClientSecretView,
  ApplicationSecurityPolicyRequest,
  ApplicationSecurityPolicyView,
  ApplicationTokenPolicyRequest,
  ApplicationTokenPolicyView,
  ApplicationVerificationPolicyRequest,
  ApplicationVerificationPolicyView,
  AuthorizationRecordView,
  GrantTypeOption,
} from '@/types/application';

// 保留 API 模块的类型导出，兼容已有页面；类型定义的唯一来源是 src/types/application.ts。
export type {
  ApplicationEndpointView,
  ApplicationAuthAttemptQuery,
  ApplicationAuthAttemptView,
  ApplicationClientPolicyRequest,
  ApplicationClientPolicyView,
  ApplicationClientScopeRequest,
  ApplicationClientScopeView,
  ApplicationClientSecretIssueRequest,
  ApplicationClientSecretIssueResult,
  ApplicationClientSecretView,
  ApplicationSecurityPolicyRequest,
  ApplicationSecurityPolicyView,
  ApplicationTokenPolicyRequest,
  ApplicationTokenPolicyView,
  ApplicationVerificationPolicyRequest,
  ApplicationVerificationPolicyView,
  AuthorizationRecordView,
  GrantTypeOption,
  OauthScopeView,
} from '@/types/application';
export { ApplicationAuthAttemptIdentifierType, ApplicationAuthAttemptType } from '@/types/application';

/**
 * 管理端内置客户端（master）的应用标识，与服务端常量 `OauthConstant.APP_ID_MASTER` 同值。
 * 它的客户端密钥由部署配置管理、供管理端登录使用，服务端对生成 / 轮换 / 吊销一律拒绝；
 * 页面据此隐藏入口，最终防线仍在服务端。
 */
export const MANAGEMENT_CLIENT_APP_ID = 'master';

const api = {
  page: '/admin/application/page',
  list: '/admin/application/list',
  save: '/admin/application/save',
  update: '/admin/application/update',
  delete: '/admin/application/delete',
  getByAppId: '/admin/application/getByAppId',
  downloadSecret: '/admin/application/downloadSecret',
  getEndpointByAppId: '/admin/application/endpoint/getByAppId',
  getClientByAppId: '/admin/application/client/getByAppId',
  updateClientById: '/admin/application/client/update',
  oauthScopeList: '/admin/platform/oauth-scope/list',
  getApplicationResource: '/admin/application/resource/getByAppId',
  saveApplicationResourceBatch: '/admin/application/resource/save/batch',
  clientSecretList: '/admin/application/application-client-secret/list',
  clientSecretGenerate: '/admin/application/application-client-secret/generate',
  clientSecretRotate: '/admin/application/application-client-secret/rotate',
  securityPolicyList: '/admin/application/application-security-policy/list',
  securityPolicySave: '/admin/application/application-security-policy/save',
  securityPolicyUpdate: '/admin/application/application-security-policy/update',
  securityPolicyUnlock: '/admin/application/application-security-policy/unlock',
  verificationPolicyGetByAppId: '/admin/application/verification-policy/getByAppId',
  verificationPolicyUpdate: '/admin/application/verification-policy/update',
  clientAuthAttemptPage: '/admin/application/client-auth-attempt/page',
  tokenPolicyList: '/admin/application/application-token-policy/list',
  tokenPolicySave: '/admin/application/application-token-policy/save',
  tokenPolicyUpdate: '/admin/application/application-token-policy/update',
  tokenPolicyDelete: '/admin/application/application-token-policy/delete',
  clientPolicyList: '/admin/application/application-client-policy/list',
  clientPolicySave: '/admin/application/application-client-policy/save',
  clientPolicyUpdate: '/admin/application/application-client-policy/update',
  clientPolicyDelete: '/admin/application/application-client-policy/delete',
  clientScopeList: '/admin/application/application-client-scope/list',
  clientScopeSave: '/admin/application/application-client-scope/save',
  clientScopeUpdate: '/admin/application/application-client-scope/update',
  clientScopeDelete: '/admin/application/application-client-scope/delete',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function applicationList(param: any) {
  return httpClient.post<any>({ url: api.list, data: param });
}

export interface ApplicationCreateRequest {
  appId?: string;
  appName: string;
  appUrl: string;
  icon?: string;
  appType: string;
  describe?: string;
  redirectUri?: string;
  logoutRedirectUri?: string;
}

export function save(param: ApplicationCreateRequest, idempotencyKey: string) {
  return httpClient.post<any>({
    url: api.save,
    data: param,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

export function update(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function getByAppId(param: any) {
  return httpClient.get<any>({ url: api.getByAppId, params: param });
}

/**
 * 下载应用当前有效客户端密钥文件（服务端附件流，与 AUW 同契约）。
 *
 * - 文件名 client-secret-<appId>.txt，正文仅 appId、clientSecret 两行；
 * - `/admin/**` 由请求层统一改写为 BFF 路由并携带会话 Cookie，页面不要自行拼 URL；
 * - 服务端拒绝时（存量密钥已脱节、非服务端应用、无权限）返回 JSON 错误信封，
 *   请求层会弹出错误提示而不是落下文件。
 */
export function downloadSecretFile(appId: string) {
  return httpClient.downloadFile({ url: api.downloadSecret, method: 'get', params: { appId } }, `client-secret-${appId}.txt`);
}

export function getEndpointByAppId(param: { appId: string }) {
  return httpClient.get<ApplicationEndpointView | null>({ url: api.getEndpointByAppId, params: param });
}

export function getClientByAppId(param: any) {
  return httpClient.get<any>({ url: api.getClientByAppId, params: param });
}

export function updateClientById(param: any) {
  return httpClient.post<any>({ url: api.updateClientById, data: param });
}

export function oauthScopeList(param: any = {}) {
  return httpClient.post<any[]>({ url: api.oauthScopeList, data: param });
}

export function getApplicationResource(param: any) {
  return httpClient.get<any>({ url: api.getApplicationResource, params: param });
}

export function saveApplicationResourceBatch(param: any) {
  return httpClient.post<any>({
    url: api.saveApplicationResourceBatch,
    data: param,
  });
}

export function listApplicationClientSecrets(appId: string) {
  return httpClient.get<ApplicationClientSecretView[]>({ url: api.clientSecretList, params: { appId } });
}

export function generateApplicationClientSecret(data: ApplicationClientSecretIssueRequest) {
  return httpClient.post<ApplicationClientSecretIssueResult>({ url: api.clientSecretGenerate, data });
}

export function rotateApplicationClientSecret(data: ApplicationClientSecretIssueRequest) {
  return httpClient.post<ApplicationClientSecretIssueResult>({ url: api.clientSecretRotate, data });
}

export function revokeApplicationClientSecret(id: number) {
  return httpClient.post<boolean>({ url: `/admin/application/application-client-secret/${id}/revoke` });
}

export function listApplicationSecurityPolicies(appId: string) {
  return httpClient.post<ApplicationSecurityPolicyView[]>({ url: api.securityPolicyList, data: { appId } });
}

export function saveApplicationSecurityPolicy(data: ApplicationSecurityPolicyRequest) {
  return httpClient.post<boolean>({ url: api.securityPolicySave, data });
}

export function updateApplicationSecurityPolicy(data: ApplicationSecurityPolicyRequest) {
  return httpClient.post<boolean>({ url: api.securityPolicyUpdate, data });
}

export function unlockApplicationSecurityPolicy(appId: string) {
  return httpClient.post<boolean>({ url: api.securityPolicyUnlock, params: { appId } });
}

export function getApplicationVerificationPolicy(appId: string) {
  return httpClient.get<ApplicationVerificationPolicyView | null>({
    url: api.verificationPolicyGetByAppId,
    params: { appId },
  });
}

export function updateApplicationVerificationPolicy(data: ApplicationVerificationPolicyRequest) {
  return httpClient.post<ApplicationVerificationPolicyView>({ url: api.verificationPolicyUpdate, data });
}

export function pageApplicationAuthAttempts(pageParam: { current: number; size: number }, data: ApplicationAuthAttemptQuery) {
  return httpClient.post<PageRecord<ApplicationAuthAttemptView>>({
    url: api.clientAuthAttemptPage,
    params: pageParam,
    data,
  });
}
export function listTokenPolicies(data: Record<string, any>) {
  return httpClient.post<ApplicationTokenPolicyView[]>({ url: api.tokenPolicyList, data });
}

export function saveTokenPolicy(data: ApplicationTokenPolicyRequest) {
  return httpClient.post<boolean>({ url: api.tokenPolicySave, data });
}

export function updateTokenPolicy(data: ApplicationTokenPolicyRequest) {
  return httpClient.post<boolean>({ url: api.tokenPolicyUpdate, data });
}

export function deleteTokenPolicy(id: number) {
  return httpClient.delete<boolean>({ url: api.tokenPolicyDelete, params: { id } });
}

export function listClientPolicies(data: Record<string, any>) {
  return httpClient.post<ApplicationClientPolicyView[]>({ url: api.clientPolicyList, data });
}

export function saveClientPolicy(data: ApplicationClientPolicyRequest) {
  return httpClient.post<boolean>({ url: api.clientPolicySave, data });
}

export function updateClientPolicy(data: ApplicationClientPolicyRequest) {
  return httpClient.post<boolean>({ url: api.clientPolicyUpdate, data });
}

export function deleteClientPolicy(id: number) {
  return httpClient.delete<boolean>({ url: api.clientPolicyDelete, params: { id } });
}

export function listAuthorizationRecords(appId: string) {
  return httpClient.get<AuthorizationRecordView[]>({
    url: `${api.tokenPolicyList.replace('/list', '/authorization-records')}`,
    params: { appId },
  });
}

export function revokeAuthorizationRecords(appId: string) {
  return httpClient.delete<number>({ url: `${api.tokenPolicyList.replace('/list', '/authorization-records/revoke')}`, params: { appId } });
}

export function listGrantTypes() {
  return httpClient.get<GrantTypeOption[]>({ url: '/admin/platform/oauth2-grant-type/options' });
}

export function listClientScopes(data: Record<string, any>) {
  return httpClient.post<ApplicationClientScopeView[]>({ url: api.clientScopeList, data });
}

export function saveClientScope(data: ApplicationClientScopeRequest) {
  return httpClient.post<boolean>({ url: api.clientScopeSave, data });
}

export function updateClientScope(data: ApplicationClientScopeRequest) {
  return httpClient.post<boolean>({ url: api.clientScopeUpdate, data });
}

export function deleteClientScope(id: number) {
  return httpClient.delete<boolean>({ url: api.clientScopeDelete, params: { id } });
}
