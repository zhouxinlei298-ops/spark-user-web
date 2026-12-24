import { httpClient } from '@sparkzxl/ui-components';

export interface PasskeyRegistrationOptions {
  challengeId: string;
  publicKey: Record<string, unknown>;
  expiresAt: number;
}

export interface PasskeyCredential {
  id: number;
  deviceName: string;
  rpId: string;
  status: string;
  lastUsedAt?: string;
  createdAt?: string;
  backupEligible: boolean;
  backupState: boolean;
  cloneWarning: boolean;
  aaguid: string;
  attestationType: string;
  attestationFormat?: string | null;
  transports: string;
  cloneWarningAt: string | null;
}

/**
 * 浏览器 WebAuthn 注册凭据的类型别名。
 *
 * <p>`.vue` 单文件组件未应用 typescript-eslint 对 `no-undef` 的关闭策略，直接书写 DOM 全局类型名会被
 * ESLint 误报为未定义；统一经由本模块引用别名，避免在组件里重复声明全局。</p>
 */
export type WebAuthnRegistrationCredential = PublicKeyCredential;

const api = {
  options: '/me/passkeys/registration/options',
  registration: '/me/passkeys/registration',
  list: '/me/passkeys',
};

export function getPasskeyRegistrationOptions() {
  return httpClient.post<PasskeyRegistrationOptions>({ url: api.options });
}

export function registerPasskey(data: {
  deviceName: string;
  challengeId: string;
  id: string;
  rawId: string;
  type: string;
  clientDataJson: string;
  attestationObject: string;
  transports?: string;
}) {
  return httpClient.post<PasskeyCredential>({ url: api.registration, data });
}

export function listPasskeys() {
  return httpClient.get<PasskeyCredential[]>({ url: api.list });
}

export function renamePasskey(id: number, deviceName: string) {
  return httpClient.patch<boolean>({ url: `${api.list}/${encodeURIComponent(String(id))}`, data: { deviceName } });
}

export function revokePasskey(id: number) {
  return httpClient.delete<boolean>({ url: `${api.list}/${encodeURIComponent(String(id))}` });
}

export function disablePasskey(id: number) {
  return httpClient.post<boolean>({ url: `${api.list}/${encodeURIComponent(String(id))}/disable` });
}

export function enablePasskey(id: number) {
  return httpClient.post<boolean>({ url: `${api.list}/${encodeURIComponent(String(id))}/enable` });
}

function decodeBase64Url(value: unknown): Uint8Array {
  if (typeof value !== 'string' || !value || /[+/]/.test(value)) throw new Error('invalid passkey options');
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - (normalized.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function encodeBase64Url(value: ArrayBuffer): string {
  const bytes = new Uint8Array(value);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function browserPublicKeyCreationOptions(options: Record<string, unknown>): PublicKeyCredentialCreationOptions {
  const source = (options.publicKey && typeof options.publicKey === 'object' ? options.publicKey : options) as Record<string, any>;
  if (!source.challenge || !source.rp || !source.user || !source.pubKeyCredParams) throw new Error('invalid passkey options');
  const user = source.user && typeof source.user === 'object' ? { ...source.user } : source.user;
  if (!user || !user.id) throw new Error('invalid passkey options');
  if (user && typeof user.id !== 'undefined') user.id = decodeBase64Url(user.id);
  const excludeCredentials = Array.isArray(source.excludeCredentials)
    ? source.excludeCredentials.map((credential: Record<string, unknown>) => ({
        ...credential,
        id: decodeBase64Url(credential.id),
      }))
    : undefined;
  return {
    ...source,
    challenge: decodeBase64Url(source.challenge),
    user,
    excludeCredentials,
  } as unknown as PublicKeyCredentialCreationOptions;
}

export function passkeyRegistrationProof(
  credential: PublicKeyCredential,
  challengeId: string,
  deviceName: string,
): Parameters<typeof registerPasskey>[0] {
  const response = credential.response as AuthenticatorAttestationResponse;
  if (!response?.clientDataJSON || !response.attestationObject) throw new Error('passkey registration was canceled');
  return {
    deviceName,
    challengeId,
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    clientDataJson: encodeBase64Url(response.clientDataJSON),
    attestationObject: encodeBase64Url(response.attestationObject),
    transports: typeof response.getTransports === 'function' ? response.getTransports().join(',') : undefined,
  };
}
