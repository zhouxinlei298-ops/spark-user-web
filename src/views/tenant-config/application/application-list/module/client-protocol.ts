export const AUTHORIZATION_CODE_GRANT = 'authorization_code';
export const AUTHORIZATION_CODE_RESPONSE_TYPE = 'code';

export interface ClientProtocolForm {
  grantTypes?: string | null;
  grantTypeList?: string[] | null;
  responseTypeCode?: string | null;
  responseTypes?: string | null;
  responseTypeCodeList?: string[] | null;
  responseTypeList?: string[] | null;
}

export function hasAuthorizationCodeGrant(grantTypeList?: string[] | null): boolean {
  return (grantTypeList || []).includes(AUTHORIZATION_CODE_GRANT);
}

/**
 * 管理页不提供响应类型输入框；授权模式变化时按 SparkIAM 固定契约派生响应类型，
 * 避免历史 SERVER 客户端的空 response_type 被原样提交给后端。
 */
export function normalizeClientProtocolForm<T extends ClientProtocolForm>(model: T): T {
  const authorizationCode = hasAuthorizationCodeGrant(model.grantTypeList);
  if (Array.isArray(model.grantTypeList)) {
    model.grantTypes = model.grantTypeList.join(' ');
  }
  model.responseTypeCode = authorizationCode ? AUTHORIZATION_CODE_RESPONSE_TYPE : '';
  model.responseTypes = authorizationCode ? AUTHORIZATION_CODE_RESPONSE_TYPE : '';
  model.responseTypeCodeList = authorizationCode ? [AUTHORIZATION_CODE_RESPONSE_TYPE] : [];
  model.responseTypeList = authorizationCode ? [AUTHORIZATION_CODE_RESPONSE_TYPE] : [];
  return model;
}

export function createIdempotencyKey(): string {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  const random = Array.from(window.crypto.getRandomValues(new Uint8Array(16)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');
  return `${Date.now().toString(16)}-${random}`;
}
