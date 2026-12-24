/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type {
  BasicInfoModel,
  ForgotPasswordParam,
  MyProfileUpdate,
  PersonalInfo,
  UserAuthorizationConsent,
  UserConsentRecord,
  UserDetail,
} from '@/types/api';
import { oauthGetNoAuth } from '@/utils/oauth-protocol-error';
import { setBffCsrfToken, toPersonalInfo, type BffSessionPayload } from '@/utils/bff-session';
import { clearManagementAuthorizationAttempt } from '@/utils/oauth-authorization';

export type {
  BasicInfoModel,
  ForgotPasswordParam,
  MyProfileUpdate,
  PersonalInfo,
  UserAuthorizationConsent,
  UserConsentRecord,
} from '@/types/api';

const api = {
  page: '/admin/user/page/management',
  save: '/admin/user/save',
  update: '/admin/user/update',
  resetPassword: '/admin/user/resetPassword',
  forgotPassword: '/admin/user/forgotPassword',
  getById: '/admin/user/getById',
  delete: '/admin/user/delete',
  deletePhysical: '/admin/user/deletePhysical',
  updateUserBasicInfo: '/admin/user/basic-info/update',
  // 个人中心接口统一使用登录用户租户，工作租户切换不影响这些请求。
  updateMyBasicInfo: '/me/basic-info/update',
  myAuthorizations: '/me/authorizations',
  revokeMyAuthorization: '/me/authorizations/revoke',
  revokeMyAuthorizations: '/me/authorizations/revoke-batch',
  myConsents: '/me/consents',
  userConsents: '/admin/user/consents',
};

/**
 * 读取 BFF 会话快照。
 *
 * <p>`/bff/session` 返回的是「身份声明 + 个人资料增强」的会话体，字段命名与 `/admin/**` 的资料接口不同，
 * 必须经 {@link toPersonalInfo} 归一化后再交给用户 Store，否则 `sub` / `preferred_username` /
 * `phone_number` / `tenant_id` 等声明字段会被当成空值。</p>
 */
export async function getPersonalInfo(): Promise<PersonalInfo> {
  const sessionInfo = await oauthGetNoAuth<BffSessionPayload>('/bff/session');
  clearManagementAuthorizationAttempt();
  setBffCsrfToken(typeof sessionInfo?.csrf_token === 'string' ? sessionInfo.csrf_token : undefined);
  return toPersonalInfo(sessionInfo);
}

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function updateUserBasicInfo(param: BasicInfoModel) {
  return httpClient.post<any>({
    url: api.updateUserBasicInfo,
    data: param,
  });
}

export function save(param: any) {
  return httpClient.post<any>({ url: api.save, data: param });
}

export function update(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}

export function resetPassword(param: any) {
  return httpClient.post<any>({ url: api.resetPassword, data: param });
}

export function getById(param: { id: string | number }) {
  return httpClient.get<UserDetail>({ url: api.getById, params: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function deletePhysical(param: any) {
  return httpClient.delete<any>({ url: api.deletePhysical, params: param });
}

/** 登录用户修改自身资料；参数不含 id、邮箱和手机号，受保护联系方式走独立验证流程。 */
export function updateMyBasicInfo(param: MyProfileUpdate) {
  return httpClient.post<any>({ url: api.updateMyBasicInfo, data: param });
}

/** 忘记密码/个人修改密码参数（手机号 + 短信验证码 + 新密码） */
/** 个人通过短信验证码修改密码 */
export function forgotPassword(param: ForgotPasswordParam) {
  return httpClient.post<boolean>({ url: api.forgotPassword, data: param });
}

/** 当前用户已授权的客户端列表 */
export function listMyAuthorizations() {
  return httpClient.get<UserAuthorizationConsent[]>({
    url: api.myAuthorizations,
  });
}

/** 撤销当前用户对指定客户端的授权 */
export function revokeMyAuthorization(appId: string) {
  return httpClient.delete<boolean>({
    url: api.revokeMyAuthorization,
    params: { appId },
  });
}

/** 批量撤销当前用户应用授权；返回实际撤销数量。 */
export function revokeMyAuthorizations(appIds: string[]) {
  return httpClient.delete<number>({
    url: api.revokeMyAuthorizations,
    data: appIds,
  });
}

export function listMyConsents() {
  return httpClient.get<UserConsentRecord[]>({ url: api.myConsents });
}

export function getUserConsents(userId: string | number) {
  return httpClient.get<UserConsentRecord[]>({ url: api.userConsents, params: { userId } });
}
