import { traceBffAuthorizationRedirect } from '@/utils/http-trace';
import { MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY } from '@/utils/authorization-recovery-request';

export interface StartManagementAuthorizationOptions {
  returnTo?: string;
  forceLogin?: boolean;
}

export function hasManagementAuthorizationAttempt(): boolean {
  return window.sessionStorage.getItem(MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY) === '1';
}

export function clearManagementAuthorizationAttempt(): void {
  window.sessionStorage.removeItem(MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY);
}

export async function startManagementAuthorization(options: StartManagementAuthorizationOptions = {}): Promise<void> {
  // 租户认证页属于授权服务器交互，不能降级为管理端 Client 登录。
  // 原交互失效后须由发起应用重新生成 state、nonce 和 PKCE。
  if (/^\/tenant\/[^/]+\/auth(?:\/|$)/.test(window.location.pathname || '')) {
    throw new Error('请返回发起登录的应用，重新发起登录');
  }
  const baseApi = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '');
  const loginUrl = new URL(`${baseApi}/bff/login`, window.location.origin);
  if (options.returnTo) {
    loginUrl.searchParams.set('return_path', options.returnTo);
  }
  if (options.forceLogin) {
    loginUrl.searchParams.set('prompt', 'login');
  }
  window.sessionStorage.setItem(MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY, '1');
  traceBffAuthorizationRedirect(loginUrl, options.returnTo);
  window.location.assign(loginUrl.toString());
}
