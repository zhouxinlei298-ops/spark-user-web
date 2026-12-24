/**
 * 管理端授权恢复的浏览器内一次性标记。
 *
 * <p>受控 OAuth 异常页自身仍不发起管理端授权；只有当它识别到本次失效来自管理端授权事务时，
 * 才写入一个用户点击产生的一次性标记，并交给管理端恢复页消费。标记只保存在当前标签页，
 * 不进入 URL，避免刷新或构造 URL 触发自动授权。</p>
 */

export const MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY = 'apollo.user.bff.authorization-attempt';

const MANAGEMENT_RELOGIN_REQUEST_KEY = 'apollo.user.management.relogin-request';

export function hasManagementAuthorizationAttempt(): boolean {
  return window.sessionStorage.getItem(MANAGEMENT_AUTHORIZATION_ATTEMPT_KEY) === '1';
}

export function requestManagementReloginOnce(): void {
  window.sessionStorage.setItem(MANAGEMENT_RELOGIN_REQUEST_KEY, '1');
}

export function consumeManagementReloginRequest(): boolean {
  const requested = window.sessionStorage.getItem(MANAGEMENT_RELOGIN_REQUEST_KEY) === '1';
  if (requested) {
    window.sessionStorage.removeItem(MANAGEMENT_RELOGIN_REQUEST_KEY);
  }
  return requested;
}
