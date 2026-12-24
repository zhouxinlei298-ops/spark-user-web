/**
 * 受控 OAuth 异常页文案。
 *
 * <p>错误分类码由授权服务下发（协议错误码或 Apollo 分类码）；文案与处理措施由前端维护，
 * 未知分类统一回落到 `server_error`，避免把服务端内部原因直接暴露给用户。</p>
 */

export interface OauthErrorCopy {
  title: string;
  message: string;
  actionText: string;
  hints: string[];
}

export const OAUTH_ERROR_COPY: Record<string, OauthErrorCopy> = {
  invalid_client: {
    title: '应用接入异常',
    message: '当前应用未成功接入统一认证，或应用与租户配置不一致。',
    actionText: '返回应用',
    hints: ['确认应用已在 IAM 管理中心登记且处于启用状态', '确认应用的租户归属与登录策略一致', '如为刚接入的应用，请联系平台管理员'],
  },
  temporarily_unavailable: {
    title: '认证页面暂不可用',
    message: '当前租户的认证页面配置尚未就绪，暂时无法展示登录页面。',
    actionText: '返回应用',
    hints: ['确认租户已绑定已登记的前端，且绑定状态为已发布', '配置刚变更时可能需要等待缓存失效', '持续失败请联系平台管理员'],
  },
  invalid_interaction: {
    title: '登录请求已失效',
    message: '本次登录请求已失效或已被使用。',
    actionText: '返回应用重新登录',
    hints: ['登录请求有效期较短，请从应用侧重新发起', '避免在多个标签页重复提交同一次登录'],
  },
  identity_unresolved: {
    title: '登录身份无法解析',
    message: '本次登录的身份信息无法解析，请返回应用重新发起登录。',
    actionText: '返回应用',
    hints: ['请从应用侧重新发起登录', '若反复出现，请联系所属租户管理员'],
  },
  social_provider_not_found: {
    title: '登录方式不可用',
    message: '当前租户未配置或已停用该登录方式，请更换其它登录方式。',
    actionText: '返回应用',
    hints: ['请更换其它登录方式重试', '若确需使用该方式，请联系所属租户管理员'],
  },
  invalid_request: {
    title: '登录请求无法继续',
    message: '本次登录请求的参数无效或缺少必要信息。',
    actionText: '返回应用重新登录',
    hints: ['请从应用侧重新发起登录', '若反复出现，请携带下方错误码联系平台管理员'],
  },
  server_error: {
    title: '认证服务异常',
    message: '认证服务处理本次请求时出现异常。',
    actionText: '返回应用',
    hints: ['请稍后重试', '若持续失败，请携带下方错误码联系平台管理员'],
  },
  account_disabled: {
    title: '账号已停用',
    message: '当前账号已停用，请联系所属租户管理员。',
    actionText: '返回应用',
    hints: ['请联系所属租户管理员确认账号状态', '账号恢复后可从应用侧重新发起登录'],
  },
  account_locked: {
    title: '登录尝试次数过多',
    message: '登录尝试次数过多，为保护账号已临时限制登录，请稍后重试。',
    actionText: '返回应用',
    hints: ['请等待锁定时间结束后重新登录', '如确认账号异常，请联系所属租户管理员'],
  },
};

export const DEFAULT_OAUTH_ERROR_KEY = 'server_error';

/**
 * 归一化错误分类码：仅接受小写字母、数字与下划线，长度不超过 64，其余一律回落到 server_error。
 */
export function normalizeOauthErrorCode(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(value)) {
    return DEFAULT_OAUTH_ERROR_KEY;
  }
  return value;
}

/**
 * 归一化租户标识：非公开租户标识（含路径分隔符、空白等）一律忽略。
 */
export function normalizeOauthErrorTenant(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(value)) {
    return '';
  }
  return value;
}

export function resolveOauthErrorCopy(errorCode: string): OauthErrorCopy {
  return OAUTH_ERROR_COPY[errorCode] ?? OAUTH_ERROR_COPY[DEFAULT_OAUTH_ERROR_KEY];
}
