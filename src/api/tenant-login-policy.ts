import { httpClient } from '@sparkzxl/ui-components';

export interface TenantLoginPolicy {
  registrationMode: 'DISABLED' | 'SELF_SERVICE' | 'INVITE_ONLY' | 'APPROVAL_REQUIRED';
  allowedLoginMethods: string;
  registrationMethods: string;
  registrationUserType: string;
  passwordResetEnabled: boolean;
  passwordResetMethods: string;
  rememberMeEnabled: boolean;
  rememberMeMaxAgeSeconds: number;
  revokeSessionsAfterReset: boolean;
  version?: number;
  rememberMeMaxAgeSecondsLimit?: number;
  /** 租户 Passkey RP 是否启用（只读，由平台管理员在「Passkey RP 配置」维护）。 */
  passkeyRpEnabled?: boolean;
  /** 租户 Passkey RP ID（只读）。 */
  passkeyRpId?: string;
  /** 租户 Passkey 精确 origin，逗号分隔（只读）。 */
  passkeyRpOrigins?: string;
}

export type TenantLoginPolicySaveCommand = Omit<TenantLoginPolicy, 'rememberMeMaxAgeSecondsLimit'>;

/**
 * 登录方式可选项。
 *
 * <p>由服务端 `TenantLoginMethod` 契约下发，是管理端勾选项与保存白名单的唯一数据源，
 * 前端不再各自维护方式字面量列表。</p>
 */
export interface TenantLoginMethodOption {
  value: string;
  displayName: string;
  loginEnabled: boolean;
  registrationEnabled: boolean;
  verificationEnabled: boolean;
}

/**
 * 注册模式可选项。
 *
 * <p>由服务端 `TenantRegistrationMode` 契约下发；`runtimeEnabled` 为 false 表示本期未接入，
 * 服务端保存校验同样会拒绝该值。</p>
 */
export interface TenantRegistrationModeOption {
  value: string;
  displayName: string;
  runtimeEnabled: boolean;
}

/**
 * 公开注册用户类型可选项。
 *
 * <p>由服务端 `UserTypeEnum` 白名单下发：非 master 租户只提供 system，master 租户可选 master
 * 或 system；服务端保存与注册运行时使用同一套校验。</p>
 */
export interface TenantRegistrationUserTypeOption {
  value: string;
  displayName: string;
  defaultOption: boolean;
}

export interface TenantLoginPolicyOptions {
  registrationModes: TenantRegistrationModeOption[];
  loginMethods: TenantLoginMethodOption[];
  registrationUserTypes: TenantRegistrationUserTypeOption[];
}

export function getTenantLoginPolicy() {
  return httpClient.get<TenantLoginPolicy>({ url: '/admin/platform/tenant-login-policy/current' });
}

export function getTenantLoginPolicyOptions() {
  return httpClient.get<TenantLoginPolicyOptions>({ url: '/admin/platform/tenant-login-policy/options' });
}

export function saveTenantLoginPolicy(data: TenantLoginPolicySaveCommand) {
  return httpClient.post<boolean>({ url: '/admin/platform/tenant-login-policy/current', data });
}
