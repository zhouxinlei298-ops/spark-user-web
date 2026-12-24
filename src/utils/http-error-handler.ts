import { ApiResponseAdapter } from '@sparkzxl/ui-components';

/**
 * HttpClientError 的最小结构描述（与 @sparkzxl/ui-components 的 HttpClientError 兼容）。
 * 避免依赖组件库 dist 中被压缩的导出名。
 */
export interface HttpErrorLike {
  type: string;
  message: string;
  code?: number | string;
  status?: number;
  data?: unknown;
}

/**
 * ResponseAdapter 最小结构（与组件库 ResponseAdapter 兼容）。
 * 用于在 4xx/5xx 响应体中识别业务信封。
 */
export interface ResponseAdapterLike<TEnvelope = unknown> {
  isEnvelope(data: unknown): data is TEnvelope;
  isSuccess(envelope: TEnvelope): boolean;
  getCode(envelope: TEnvelope): number | string | undefined;
  getMessage(envelope: TEnvelope): string;
}

/**
 * OAuth2 标准错误响应（RFC 6749 §5.2 / OIDC error response）。
 */
export interface OAuth2ErrorResponse {
  error: string;
  error_description?: string;
  error_uri?: string;
}

/** 四类语义化错误处理器 */
export interface HttpErrorHandlers {
  onUnauthorized: (error: HttpErrorLike) => void;
  onForbidden: (error: HttpErrorLike) => void;
  onBusinessError: (error: HttpErrorLike) => void;
  onHttpError: (error: HttpErrorLike) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

/**
 * 判断是否 OAuth2 协议错误格式 { error: "invalid_token", error_description: "..." }。
 * 业务信封（含 success 字段）不误判为 OAuth2 错误。
 */
function isOAuth2Error(data: unknown): data is OAuth2ErrorResponse {
  if (!isRecord(data) || typeof data.error !== 'string') {
    return false;
  }
  return !('success' in data);
}

/**
 * 创建 onRequestError 处理器。
 *
 * http-client 在 HTTP 4xx/5xx 时调用 onRequestError，传入的 HttpClientError
 * 携带 status（HTTP 状态码）和 data（响应体）。
 *
 * 本函数按优先级依次匹配两种结构化错误格式：
 * 1. 业务信封 { success: false, code: 401 } — 通过 ResponseAdapter 识别，按 code 路由
 * 2. OAuth2 协议错误 { error: "invalid_token" } — 按 HTTP status 路由
 *
 * 这使得 OAuth2 端点返回的 { error: "invalid_token" } + HTTP 401
 * 与业务信封返回的 { success: false, code: 401 } + HTTP 200
 * 都能正确路由到 onUnauthorized，保持一致的 401 处理行为。
 *
 * @param handlers 四类语义化处理器
 * @param adapter 业务信封适配器（默认 ApiResponseAdapter，与 2xx 解包用同一个 adapter）
 */
export function createRequestErrorHandler(
  handlers: HttpErrorHandlers,
  adapter: ResponseAdapterLike = ApiResponseAdapter,
): (error: HttpErrorLike) => void {
  return (error: HttpErrorLike) => {
    const { data, status } = error;

    // 1. 业务信封格式（4xx 响应体也可能是 { success: false, code: 401 }）
    if (data && adapter.isEnvelope(data) && !adapter.isSuccess(data)) {
      const code = adapter.getCode(data);
      const message = adapter.getMessage(data);
      const enriched: HttpErrorLike = { ...error, message };
      if (code === 401 || status === 401) {
        handlers.onUnauthorized(enriched);
        return;
      }
      if (code === 403 || status === 403) {
        handlers.onForbidden(enriched);
        return;
      }
      handlers.onBusinessError(enriched);
      return;
    }

    // 2. OAuth2 协议错误 { error: "invalid_token", error_description: "..." }
    if (data && isOAuth2Error(data)) {
      const oauth2 = data as OAuth2ErrorResponse;
      const enriched: HttpErrorLike = { ...error, message: oauth2.error_description || oauth2.error };
      if (status === 401) {
        handlers.onUnauthorized(enriched);
        return;
      }
      if (status === 403) {
        handlers.onForbidden(enriched);
        return;
      }
      handlers.onBusinessError(enriched);
      return;
    }

    // 3. 其他 HTTP/网络/超时错误
    handlers.onHttpError(error);
  };
}
