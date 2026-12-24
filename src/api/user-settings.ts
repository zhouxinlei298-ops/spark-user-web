import { httpClient } from '@sparkzxl/ui-components';
import type { PageResult, MyLoginLog } from '@/types/api';
import { desensitizationEmail, desensitizationMobile } from '@/utils/util';

export type { MyLoginLog };

export type ContactChannel = 'phone' | 'email';

/** 联系方式变更验证状态；验证码与目标绑定，展示仅保留脱敏目标。 */
export interface ContactChangeChallenge {
  maskedTarget: string;
}

export interface MyLoginLogPageParam {
  current: number;
  size: number;
}

const api = {
  phoneChangeStart: '/me/contact/phone/code',
  phoneChangeConfirm: '/me/contact/phone',
  emailChangeStart: '/me/contact/email/code',
  emailChangeConfirm: '/me/contact/email',
  loginLogs: '/me/login-logs',
  revokeAllAuthorizations: '/me/authorizations/revoke-all',
};

/** 发起当前用户手机号变更验证；完整手机号只出现在请求体中。 */
export function startMyPhoneContactChange(newTarget: string) {
  return httpClient.post<boolean>({
    url: api.phoneChangeStart,
    data: { phoneNumber: newTarget },
  });
}

/** 确认当前用户手机号变更。 */
export function confirmMyPhoneContactChange(newTarget: string, verificationCode: string) {
  return httpClient.post<boolean>({
    url: api.phoneChangeConfirm,
    data: { phoneNumber: newTarget, code: verificationCode },
  });
}

/** 发起当前用户邮箱变更验证；完整邮箱只出现在请求体中。 */
export function startMyEmailContactChange(newTarget: string) {
  return httpClient.post<boolean>({
    url: api.emailChangeStart,
    data: { email: newTarget },
  });
}

/** 确认当前用户邮箱变更。 */
export function confirmMyEmailContactChange(newTarget: string, verificationCode: string) {
  return httpClient.post<boolean>({
    url: api.emailChangeConfirm,
    data: { email: newTarget, code: verificationCode },
  });
}

/** 本地脱敏新联系方式；完整值只保留在待确认请求中，不再展示。 */
export function maskContactTarget(channel: ContactChannel, target: string) {
  return channel === 'phone' ? desensitizationMobile(target) : desensitizationEmail(target);
}

/** 分页查询当前用户完整登录历史；身份过滤由服务端登录态完成。 */
export function pageMyLoginLogs(pageParam: MyLoginLogPageParam) {
  return httpClient.get<PageResult<MyLoginLog>>({
    url: api.loginLogs,
    params: pageParam,
  });
}

/** 撤销当前用户全部应用授权；返回实际撤销数量。 */
export function revokeAllMyAuthorizations() {
  return httpClient.delete<number>({
    url: api.revokeAllAuthorizations,
  });
}

/** 密码变更的验证码与写操作固定绑定登录用户租户。 */
export function sendMyPasswordChangeCode(phoneNumber: string) {
  return httpClient.post<boolean>({ url: '/me/password/code', data: { phoneNumber } });
}

export function changeMyPassword(data: { phoneNumber: string; verificationCode: string; password: string }) {
  return httpClient.post<boolean>({ url: '/me/password', data });
}
