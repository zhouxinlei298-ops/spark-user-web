import type { HttpRequestContext } from '@sparkzxl/ui-components';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { traceHttpRequest } from './http-trace';

describe('HTTP tracing', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('sends the stable browser trace ID as the protocol correlation header', () => {
    const values = new Map<string, string>([['apollo.user.http.trace-id', 'web-correlation-001']]);
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
      crypto: {
        randomUUID: () => 'generated-correlation-001',
      },
      location: {
        pathname: '/console/users',
      },
    });
    const headers: Record<string, string> = {};
    const context = {
      requestId: 'request-001',
      url: '/bff/session',
      method: 'get',
      config: { headers },
    } as unknown as HttpRequestContext;

    traceHttpRequest(context);

    expect(headers['X-Correlation-ID']).toBe('web-correlation-001');
  });

  it('does not print HTTP trace logs unless explicitly enabled', () => {
    vi.stubEnv('VITE_APP_HTTP_TRACE', 'false');
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: () => 'web-correlation-001',
        setItem: vi.fn(),
      },
      location: {
        pathname: '/console/users',
      },
    });
    const consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const context = {
      requestId: 'request-001',
      url: '/bff/session',
      method: 'get',
      config: { headers: {} },
    } as unknown as HttpRequestContext;

    traceHttpRequest(context);

    expect(consoleInfo).not.toHaveBeenCalled();
  });
});
