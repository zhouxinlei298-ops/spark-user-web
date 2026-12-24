import type { OAuthScope } from './types';

/**
 * 常用 OAuth 作用域列表
 */
export const COMMON_SCOPES: readonly OAuthScope[] = [
  {
    code: 'profile',
    name: '访问用户信息',
    description: '获取您的基本资料（昵称、头像、地区及性别）',
  },
  {
    code: 'email',
    name: '访问邮箱',
    description: '获取您的邮箱地址',
  },
  {
    code: 'phone',
    name: '访问手机号',
    description: '获取您的手机号码',
  },
  {
    code: 'address',
    name: '访问地址',
    description: '获取您的地址信息',
  },
] as const;

/**
 * 默认授权作用域
 */
export const DEFAULT_SCOPES: readonly string[] = ['profile'] as const;

/**
 * OAuth 响应类型枚举
 * https://tools.ietf.org/html/rfc6749
 * https://openid.net/specs/oauth-v2-multiple-response-types-1_0.html
 */
export enum ResponseType {
  /** 授权码模式 - https://tools.ietf.org/html/rfc6749#section-3.1.1 */
  CODE = 'code',
  /** 简化模式（不推荐） - https://tools.ietf.org/html/rfc6749#section-4.2.1 */
  TOKEN = 'token',
  /** ID Token - 用于 OpenID Connect */
  ID_TOKEN = 'id_token',
  /** ID Token + Access Token */
  ID_TOKEN_TOKEN = 'id_token token',
  /** Code + ID Token */
  CODE_ID_TOKEN = 'code id_token',
  /** Code + Access Token */
  CODE_TOKEN = 'code token',
  /** Code + ID Token + Access Token */
  CODE_ID_TOKEN_TOKEN = 'code id_token token',
  /** 无响应 - https://openid.net/specs/oauth-v2-multiple-response-types-1_0.html#none */
  NONE = 'none',
}
