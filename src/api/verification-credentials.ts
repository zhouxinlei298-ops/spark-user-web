import { httpClient } from '@sparkzxl/ui-components';

/** 附加验证凭据（不含任何密钥材料）。 */
export interface VerificationCredential {
  verificationMethod: string;
  instanceId: string;
  displayName?: string;
  targetMasked?: string;
  status: string;
  verifiedAt?: string;
  lastUsedAt?: string;
  pendingConfirmation: boolean;
}

/** TOTP 绑定发起结果，只返回 otpauth URI。 */
export interface TotpEnrollment {
  instanceId: string;
  otpAuthUri: string;
}

/** 短信手机号绑定发起结果。 */
export interface SmsEnrollment {
  instanceId: string;
  targetMasked: string;
}

/** 恢复码生成结果，明文只在本次响应中出现一次。 */
export interface RecoveryCodeBatch {
  codes: string[];
  generatedAt?: string;
}

/** 恢复码状态。 */
export interface RecoveryCodeStatus {
  activeCount: number;
}

/**
 * 当前用户可用的附加验证方式（服务端能力下发）。
 *
 * <p>取值形如 `TOTP` / `SMS_OTP` / `RECOVERY_CODE` / `WEBAUTHN`；未开通短信或未启用 WebAuthn RP 时，
 * 服务端不会下发对应方式，前端据此决定是否展示该方式，避免推荐用户无法完成的配置项。</p>
 */
export interface VerificationCapability {
  methods: string[];
}

const baseUrl = '/me/verification-credentials';

export function listVerificationCredentials() {
  return httpClient.get<VerificationCredential[]>({ url: baseUrl });
}

export function verificationCapabilities() {
  return httpClient.get<VerificationCapability>({ url: `${baseUrl}/capabilities` });
}

export function startTotpEnrollment() {
  return httpClient.post<TotpEnrollment>({ url: `${baseUrl}/totp/enrollment` });
}

export function confirmTotpEnrollment(code: string) {
  return httpClient.post<boolean>({ url: `${baseUrl}/totp/enrollment/confirm`, data: { code } });
}

export function startSmsEnrollment(phoneNumber: string) {
  return httpClient.post<SmsEnrollment>({ url: `${baseUrl}/sms/enrollment`, data: { phoneNumber } });
}

export function confirmSmsEnrollment(code: string) {
  return httpClient.post<boolean>({ url: `${baseUrl}/sms/enrollment/confirm`, data: { code } });
}

export function disableVerificationCredential(verificationMethod: string, instanceId?: string) {
  return httpClient.delete<boolean>({
    url: baseUrl,
    params: { verificationMethod, instanceId },
  });
}

export function recoveryCodeStatus() {
  return httpClient.get<RecoveryCodeStatus>({ url: `${baseUrl}/recovery-codes` });
}

export function generateRecoveryCodes() {
  return httpClient.post<RecoveryCodeBatch>({ url: `${baseUrl}/recovery-codes` });
}

export function revokeRecoveryCodes() {
  return httpClient.delete<number>({ url: `${baseUrl}/recovery-codes` });
}

export { baseUrl as verificationCredentialBaseUrl };
