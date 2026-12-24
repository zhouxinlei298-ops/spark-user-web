import { message as Message, notification as Notification } from 'antdv-next';
import { httpClient } from '@sparkzxl/ui-components';
import type { Router } from 'vue-router';
import appSettings from '@/config/setting.config';
import { isManagementBffRoute, toManagementApiUrl } from '@/utils/management-api';
import { clearBffSession, getBffCsrfToken } from '@/utils/bff-session';
import { createRequestErrorHandler, type HttpErrorLike } from '@/utils/http-error-handler';
import { traceHttpError, traceHttpRequest, traceHttpResponse } from '@/utils/http-trace';
import { hasManagementAuthorizationAttempt, startManagementAuthorization } from '@/utils/oauth-authorization';

let initialized = false;

let handlingUnauthorized = false;

function handleUnauthorized(router: Router): void {
  if (/^\/tenant\/[^/]+\/auth(?:\/|$)/.test(window.location.pathname)) {
    Message.error('认证请求无法继续，请返回发起登录的应用，重新发起登录');
    return;
  }
  if (handlingUnauthorized) return;
  handlingUnauthorized = true;

  // clearBffSession 已由 httpClient.auth.clearAuth 统一执行；这里只处理恢复交互。
  if (hasManagementAuthorizationAttempt()) {
    // 401（未认证）场景落到恢复页引导重新登录；403 仅用于已登录但无权限。
    router
      .push({ path: '/401', query: { auth_error: 'authorization_failed' } })
      .catch(() => undefined)
      .finally(() => {
        handlingUnauthorized = false;
      });
    return;
  }

  // startManagementAuthorization 是浏览器级跳转；保持锁定，避免并发 401 在页面卸载前重复触发。
  startManagementAuthorization({ returnTo: window.location.pathname + window.location.search }).catch(() => {
    window.location.href = '/login';
  });
}

export function initializeHttpClient(router: Router): void {
  if (initialized) return;
  initialized = true;

  const errorHandlers = {
    // 401 — BFF 会话过期或 OAuth2 invalid_token：首次走 BFF 静默登录，重复失败则停在恢复页
    onUnauthorized: () => handleUnauthorized(router),
    // 403 — access_denied 或业务信封 code=403
    onForbidden: (error: HttpErrorLike) => {
      Message.error({ content: error.message || '您没有权限执行此操作', duration: 3 });
    },
    // 其他业务错误
    onBusinessError: (error: HttpErrorLike) => {
      const errorCode =
        typeof (error.data as { errorCode?: unknown } | undefined)?.errorCode === 'string'
          ? (error.data as { errorCode: string }).errorCode
          : error.code;
      if (errorCode === 'FLOW_GRAPH_CONTRACT_UPGRADE_REQUIRED') {
        Message.warning({ content: '页面版本已更新，请刷新', duration: 4 });
        return;
      }
      Message.error({ content: error.message || '操作失败', duration: 3 });
    },
    // 通用 HTTP/网络/超时错误（4xx 响应体不含结构化错误时降级到此处）
    onHttpError: (error: HttpErrorLike) => {
      Notification.error({ title: '请求失败', description: error.message, duration: 3 });
    },
  };

  httpClient.init({
    baseUrl: import.meta.env.VITE_APP_BASE_API,
    tokenHeader: appSettings.tokenHeader,
    ...appSettings.http,
    auth: {
      skip: true,
      getAccessToken: () => null,
      getTenantId: () => null,
      clearAuth: clearBffSession,
    },
    error: {
      onUnauthorized: errorHandlers.onUnauthorized,
      onForbidden: errorHandlers.onForbidden,
      onBusinessError: errorHandlers.onBusinessError,
      // 4xx/5xx 响应：检查响应体是否为 OAuth2 {error} 或业务信封，按语义路由
      onRequestError: createRequestErrorHandler(errorHandlers),
    },
    hooks: {
      onRequest: ({ config, method }) => {
        if (config.url) {
          config.url = toManagementApiUrl(config.url);
        }
        delete config.headers?.tenantId;
        const csrfToken = getBffCsrfToken();
        if (csrfToken && isManagementBffRoute(String(config.url ?? '')) && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
          config.headers = config.headers || {};
          config.headers['X-CSRF-Token'] = csrfToken;
        }
        traceHttpRequest({
          requestId: String(config.headers?.['X-Request-ID'] ?? ''),
          url: String(config.url ?? ''),
          method,
          config,
        });
      },
      onResponse: traceHttpResponse,
      onError: traceHttpError,
    },
  });
}
