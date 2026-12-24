import type { HttpErrorContext, HttpRequestContext, HttpResponseContext } from '@sparkzxl/ui-components';

const TRACE_ID_STORAGE_KEY = 'apollo.user.http.trace-id';
const TRACE_ID_HEADER = 'X-Correlation-ID';

function tracingEnabled(): boolean {
  return import.meta.env.VITE_APP_HTTP_TRACE === 'true';
}

function createTraceId(): string {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function currentRoute(): string {
  return window.location?.pathname ?? '';
}

function log(event: string, detail: Record<string, unknown>): void {
  if (tracingEnabled()) {
    console.info(`[http-trace] ${event}`, detail);
  }
}

function errorMessage(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.message;
  }
  return typeof error === 'string' ? error : undefined;
}

/** Returns one stable trace ID for the current browser tab and its BFF redirects. */
export function getHttpTraceId(): string {
  const existing = window.sessionStorage.getItem(TRACE_ID_STORAGE_KEY);
  if (existing) {
    return existing;
  }
  const traceId = createTraceId();
  window.sessionStorage.setItem(TRACE_ID_STORAGE_KEY, traceId);
  return traceId;
}

export function traceHttpRequest(context: HttpRequestContext): void {
  const traceId = getHttpTraceId();
  context.config.headers[TRACE_ID_HEADER] = traceId;
  log('request', {
    traceId,
    requestId: context.requestId,
    method: context.method,
    url: context.url,
    route: currentRoute(),
  });
}

export function traceHttpResponse(context: HttpResponseContext): void {
  log('response', {
    traceId: getHttpTraceId(),
    requestId: context.requestId,
    method: context.method,
    url: context.url,
    status: context.status,
    duration: context.duration,
  });
}

export function traceHttpError(context: HttpErrorContext): void {
  log('error', {
    traceId: getHttpTraceId(),
    requestId: context.requestId,
    method: context.method,
    url: context.url,
    status: context.status,
    duration: context.duration,
    type: context.type,
    message: errorMessage(context.error),
  });
}

export function traceBffAuthorizationRedirect(loginUrl: URL, returnTo?: string): void {
  log('redirect-to-bff-login', {
    traceId: getHttpTraceId(),
    loginPath: loginUrl.pathname,
    returnPath: returnTo?.split('?')[0],
  });
}
