import { httpClient } from '@sparkzxl/ui-components';

export interface OAuthProtocolErrorResponse {
  error: string;
  iam_error_code?: string;
  error_description?: string;
  error_uri?: string;
}

interface OAuthRequestOptions {
  url: string;
  data?: unknown;
  contentType?: string;
}

interface ErrorLike {
  data?: unknown;
  response?: {
    data?: unknown;
    status?: number;
  };
  status?: number;
}

export class OAuthProtocolError extends Error {
  readonly protocolCode: string;

  readonly code: string;

  readonly description?: string;

  readonly status?: number;

  readonly errorUri?: string;

  readonly originalError?: unknown;

  constructor(response: OAuthProtocolErrorResponse, originalError?: unknown, status?: number) {
    super(response.error_description || response.error);
    this.name = 'OAuthProtocolError';
    this.protocolCode = response.error;
    this.code = response.iam_error_code || response.error;
    this.description = response.error_description;
    this.status = status;
    this.errorUri = response.error_uri;
    this.originalError = originalError;
  }
}

const OAUTH_ERROR_OPTIONS = Object.freeze({
  skipHandler: true,
  throwStandardError: true,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function getOAuthProtocolErrorResponse(value: unknown): OAuthProtocolErrorResponse | undefined {
  if (!isRecord(value) || typeof value.error !== 'string') {
    return undefined;
  }
  return {
    error: value.error,
    iam_error_code: typeof value.iam_error_code === 'string' ? value.iam_error_code : undefined,
    error_description: typeof value.error_description === 'string' ? value.error_description : undefined,
    error_uri: typeof value.error_uri === 'string' ? value.error_uri : undefined,
  };
}

function getErrorStatus(error: ErrorLike): number | undefined {
  return error.status ?? error.response?.status;
}

export function toOAuthProtocolError(error: unknown): OAuthProtocolError | undefined {
  if (error instanceof OAuthProtocolError) {
    return error;
  }
  if (!isRecord(error)) {
    return undefined;
  }
  const failure = error as ErrorLike;
  const response = getOAuthProtocolErrorResponse(failure.data ?? failure.response?.data);
  return response ? new OAuthProtocolError(response, error, getErrorStatus(failure)) : undefined;
}

export function createOAuthProtocolError(code: string, description?: string): OAuthProtocolError {
  return new OAuthProtocolError({ error: code, error_description: description });
}

export function getOAuthProtocolErrorCode(error: unknown): string | undefined {
  return toOAuthProtocolError(error)?.code;
}

export function describeOAuthProtocolError(error: unknown, fallback: string): string {
  const protocolError = toOAuthProtocolError(error);
  if (protocolError?.code === 'invalid_interaction' || protocolError?.code === 'not_found') {
    return '本次登录请求已失效或不存在，请返回发起登录的应用后重试';
  }
  if (protocolError?.code === 'identity_unresolved') {
    return '登录身份无法解析，请返回发起登录的应用后重试';
  }
  if (protocolError?.code === 'social_provider_not_found') {
    return '该登录方式未配置或已停用，请更换其它登录方式';
  }
  if (protocolError?.code === 'invalid_credentials') {
    return '账号或密码错误，请重新输入。';
  }
  if (protocolError?.code === 'account_disabled') {
    return '当前账号已停用，请联系所属租户管理员。';
  }
  if (protocolError?.code === 'account_locked') {
    return protocolError.description || '登录尝试次数过多，为保护账号已临时限制登录，请稍后重试。';
  }
  if (protocolError?.code === 'webauthn_unsupported') {
    return '当前浏览器不支持 Passkey，请使用密码登录';
  }
  if (protocolError?.code === 'webauthn_canceled') {
    return 'Passkey 验证已取消，可重试或使用密码登录';
  }
  if (protocolError?.code === 'webauthn_failed') {
    return 'Passkey 验证未完成，请重试';
  }
  if (protocolError?.code === 'passkey_credential_unknown') {
    return '该 Passkey 已在服务端失效或未被识别；请先在设备（iCloud 钥匙串 / 系统密码）中删除该 Passkey，再重新登录或注册';
  }
  if (protocolError?.code === 'passkey_credential_not_active') {
    return '该 Passkey 已在服务端撤销或停用；请先在设备（iCloud 钥匙串 / 系统密码）中删除该 Passkey，再重新注册或改用其它登录方式';
  }
  if (protocolError?.code === 'passkey_assertion_rejected') {
    return 'Passkey 校验未通过，请重试；若反复失败请重新注册该设备的 Passkey';
  }
  if (
    protocolError?.code === 'challenge_expired' ||
    protocolError?.code === 'challenge_not_found' ||
    protocolError?.code === 'challenge_consumed'
  ) {
    return 'Passkey 登录请求已失效，请重试';
  }
  if (protocolError?.code === 'verification_enrollment_required') {
    return '当前账号尚未绑定该附加验证方式，请在登录后到「安全设置」中完成绑定';
  }
  if (protocolError?.code === 'verification_command_required') {
    return '本次验证交互已失效，请返回登录页重新发起验证';
  }
  if (protocolError?.code === 'verification_method_mismatch') {
    return '验证方式已发生变化，请刷新页面后重新选择验证方式';
  }
  if (protocolError?.code === 'verification_code_invalid' || protocolError?.code === 'invalid_verification') {
    return '验证码校验失败，请重新输入或更换验证方式';
  }
  if (protocolError?.code === 'server_error' || protocolError?.code === 'temporarily_unavailable') {
    return '登录服务暂时不可用，请稍后重试。';
  }
  return protocolError?.message || (error instanceof Error ? error.message : fallback);
}

export function describePasskeyError(error: unknown, fallback = 'Passkey 验证未完成，请重试'): string {
  const code = getOAuthProtocolErrorCode(error);
  if (code === 'webauthn_unsupported') return '当前浏览器不支持 Passkey，请使用密码登录';
  if (code === 'webauthn_canceled') return 'Passkey 验证已取消，可重试或使用密码登录';
  if (code === 'passkey_credential_unknown') {
    return '该 Passkey 已在服务端失效或未被识别；请先在设备（iCloud 钥匙串 / 系统密码）中删除该 Passkey，再重新登录或注册';
  }
  if (code === 'passkey_credential_not_active') {
    return '该 Passkey 已在服务端撤销或停用；请先在设备（iCloud 钥匙串 / 系统密码）中删除该 Passkey，再重新注册或改用其它登录方式';
  }
  if (code === 'passkey_assertion_rejected') {
    return 'Passkey 校验未通过，请重试；若反复失败请重新注册该设备的 Passkey';
  }
  if (code === 'challenge_expired' || code === 'challenge_not_found' || code === 'challenge_consumed' || code === 'invalid_interaction') {
    return 'Passkey 登录请求已失效，请重试';
  }
  return fallback;
}

async function normalizeOAuthRequest<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw toOAuthProtocolError(error) || error;
  }
}

export function oauthGetNoAuth<T>(url: string): Promise<T> {
  return normalizeOAuthRequest(httpClient.getNoAuth<T>({ url, error: OAUTH_ERROR_OPTIONS }));
}

export function oauthGet<T>(url: string): Promise<T> {
  return normalizeOAuthRequest(httpClient.get<T>({ url, error: OAUTH_ERROR_OPTIONS }));
}

export function oauthPostNoAuth<T>({ url, data, contentType }: OAuthRequestOptions): Promise<T> {
  return normalizeOAuthRequest(
    httpClient.postNoAuth<T>({
      url,
      data,
      contentType,
      error: OAUTH_ERROR_OPTIONS,
    }),
  );
}
