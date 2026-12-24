/**
 * OAuth 2.0 授权作用域类型
 */
export interface OAuthScope {
  /** 作用域标识 */
  code: string;
  /** 作用域名称 */
  name: string;
  /** 作用域描述 */
  description: string;
}

/**
 * 第三方应用信息
 */
export interface OAuthClientInfo {
  /** 客户端 ID */
  clientId: string;
  /** 应用名称 */
  appName: string;
  /** 应用 Logo */
  appLogo?: string;
  /** 开发者/公司名称 */
  developer?: string;
  /** 应用主页 */
  homepage?: string;
  /** 隐私政策链接 */
  privacyPolicy?: string;
  /** 申请时间 */
  applyTime?: string;
}

/**
 * OAuth 客户端详细信息（对应后端 ClientDetail）
 */
export interface ClientDetail {
  id?: string;
  /** 应用名称 */
  appName?: string;
  /** 客户端ID */
  clientId?: string;
  /** 客户端密钥 */
  clientSecret?: string;
  /** 登录成功后的回调地址 */
  redirectUri?: string;
  /** 登出成功后的回调地址 */
  logoutRedirectUri?: string;
  /** 应用logo */
  logo?: string;
  /** 应用状态 */
  available?: boolean;
  /** 应用描述 */
  description?: string;
  /** 授权范围 */
  scopes?: string;
  /** 授权类型 */
  grantTypes?: string;
  /** 响应类型 */
  responseTypes?: string;
  /** code授权码有效时间（秒） */
  codeExpiresIn?: number;
  /** id token有效时间（秒） */
  idTokenExpiresIn?: number;
  /** access token有效时间（秒） */
  accessTokenExpiresIn?: number;
  /** refresh token有效时间（秒） */
  refreshTokenExpiresIn?: number;
  /** 是否自动授权 */
  autoApprove?: boolean;
  /** 是否启用pkce增强协议 */
  enablePkce?: boolean;
  /** pkce挑战码加密方式 */
  codeChallengeMethod?: string;
}

/**
 * 确认授权接口响应
 */
export interface ConfirmCustomizeResponse {
  /** 当前授权应用的详细信息 */
  clientDetail: ClientDetail;
  /** 当前应用的授权 scope 列表 */
  scopeInfos: OAuthScope[];
  /** form 表单的 action 值 */
  requestPath: string;
  /** 租户id */
  tenantId: string;
  /** 租户名称 */
  tenantName: string;
}

/**
 * 授权请求参数
 */
export interface OAuthAuthorizeParams {
  /** 客户端 ID */
  client_id: string;
  /** 响应类型 (code, token) */
  response_type: string;
  /** 重定向 URI */
  redirect_uri: string;
  /** 授权范围 */
  scope?: string;
  /** 状态参数（用于防止 CSRF） */
  state?: string;
}

/**
 * 确认授权数据
 */
export interface OAuthConfirmData extends OAuthAuthorizeParams {
  /** 是否同意授权 */
  approved: boolean;
  /** 用户 ID */
  userId: string;
}
