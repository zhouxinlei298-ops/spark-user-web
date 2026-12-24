import { httpClient } from '@sparkzxl/ui-components';

/**
 * 会话管理 API。
 *
 * <p>BFF 会话接口（/bff/security/**）返回纯 JSON 而非 R 信封，必须显式 skipUnwrap；
 * 撤销当前用户在登录租户下的 SSO 会话走 /admin/** 管理面信封通道。两者语义不同：
 * BFF 会话是本应用的登录会话，SSO 会话是认证中心的单点登录会话。</p>
 */

/** 脱敏后的会话展示视图；publicHandle 是唯一对外句柄，不含服务端 sessionId。 */
export interface BffSessionView {
  publicHandle: string;
  current: boolean;
  browser?: string | null;
  operatingSystem?: string | null;
  mobile?: boolean | null;
  maskedIp?: string | null;
  createdAt?: string | null;
  lastAccessedAt?: string | null;
}

export interface BffSessionListResult {
  current: string;
  sessions: BffSessionView[];
}

const api = {
  sessions: '/bff/security/sessions',
  revokeOthers: '/bff/security/sessions/others',
  revokeAllSsoSessions: '/me/sso-sessions/revoke-all',
};

/** 查询当前用户的活跃 BFF 会话列表；当前会话必然包含并置顶。 */
export function listMyBffSessions() {
  return httpClient.get<BffSessionListResult>({
    url: api.sessions,
    response: { skipUnwrap: true },
  });
}

/** 按 publicHandle 撤销当前用户的一个 BFF 会话；撤销当前会话时服务端会清除 Cookie。 */
export function revokeMyBffSession(publicHandle: string) {
  return httpClient.delete<void>({
    url: `${api.sessions}/${encodeURIComponent(publicHandle)}`,
    response: { skipUnwrap: true },
  });
}

/** 撤销当前用户的其他 BFF 会话；当前浏览器所在会话不会被撤销。 */
export function revokeMyOtherBffSessions() {
  return httpClient.delete<{ revoked: number }>({
    url: api.revokeOthers,
    response: { skipUnwrap: true },
  });
}

/** 撤销当前用户在登录租户下的全部 SSO 登录会话；返回实际撤销数量。 */
export function revokeAllMySsoSessions() {
  return httpClient.post<number>({
    url: api.revokeAllSsoSessions,
  });
}
