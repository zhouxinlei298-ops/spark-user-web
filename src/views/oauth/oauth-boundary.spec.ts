import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getPublicRegistrationPolicy, getPublicTenantLoginPolicy } from '@/api/public-auth';
import { getAuthorizationInteraction, getAuthorizationTotpEnrollment, resumeWithCommand } from '@/utils/oauth-interaction';

/**
 * 租户认证页请求来源边界测试。
 *
 * <p>边界计划 §5.1 / §5.2 / §11.4-3：认证页与认证请求层只能调用授权服务器的
 * `/oauth/interactions/**` 与公共租户账号接口，不得引用管理端 BFF 请求模块、管理端 Store 或
 * BFF 会话工具，也不得发起 `/bff/**` 请求（历史上「交互失效 → 回退 `/bff/login`」正是此处穿透）。
 * 同一规则的 lint 级门禁是 `scripts/check-oauth-boundary.mjs`；本测试覆盖到页面文件本身。</p>
 */
const httpClientMock = vi.hoisted(() => ({ getNoAuth: vi.fn(), postNoAuth: vi.fn() }));

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: httpClientMock }));

/** 认证页与租户认证路由模块（必须存在，缺失即失败）。 */
const AUTH_PAGE_SOURCES = [
  'src/views/oauth/login/index.vue',
  'src/views/oauth/login/module/LoginForm.vue',
  'src/views/oauth/authorize/index.vue',
  'src/views/oauth/authorize/module/AuthorizeForm.vue',
  'src/views/oauth/verification/index.vue',
  'src/views/oauth/register/index.vue',
  'src/views/oauth/forgot-password/index.vue',
  'src/views/oauth/error/index.vue',
  'src/views/oauth/logout-confirm/index.vue',
  'src/router/modules/tenant-auth.ts',
  'src/router/modules/tenant-logout-confirm.ts',
  'src/router/modules/auth-error.ts',
];

/** 认证面不得引用的管理端模块。 */
const FORBIDDEN_SPECIFIERS = [
  /^@\/api\/bff/,
  /^@\/utils\/bff-session$/,
  /^@\/utils\/management-api$/,
  /^@\/utils\/oauth-authorization$/,
  /^@\/store(\/|$)/,
  /^@\/hooks\/user$/,
  /^@\/api\/user$/,
  /^@\/api\/login$/,
  /^@\/api\/security-sessions$/,
  /^@\/api\/tenant$/,
];

/** 模块标识符（静态 import / 动态 import / require）。 */
const MODULE_SPECIFIER_PATTERN = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;

/** 注释替换为等长空白，保留行号；文案里提到 `/bff/login` 不应误判。 */
function maskComments(text: string): string {
  const blank = (match: string) => match.replace(/[^\n]/g, ' ');
  return text
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(?<![:'"`\\])\/\/[^\n]*/g, blank);
}

function readSource(relativePath: string): string {
  return maskComments(readFileSync(join(process.cwd(), relativePath), 'utf8'));
}

function requestedUrls(): string[] {
  return [
    ...httpClientMock.getNoAuth.mock.calls.map((call) => String(call[0].url)),
    ...httpClientMock.postNoAuth.mock.calls.map((call) => String(call[0].url)),
  ];
}

beforeEach(() => {
  httpClientMock.getNoAuth.mockReset();
  httpClientMock.postNoAuth.mockReset();
});

describe('tenant authentication page request sources', () => {
  it('calls only authorization-server interaction endpoints from the interaction request layer', async () => {
    httpClientMock.getNoAuth.mockResolvedValue({});
    httpClientMock.postNoAuth.mockResolvedValue({});

    await getAuthorizationInteraction('i-1');
    await getAuthorizationTotpEnrollment({ interactionId: 'i-1', csrfToken: 'c-1' });
    await resumeWithCommand({ interactionId: 'i-1', csrfToken: 'c-1' }, { type: 'verification.resend', method: 'SMS_OTP' });

    const urls = requestedUrls();
    expect(urls).toHaveLength(3);
    urls.forEach((url) => {
      expect(url.startsWith('/oauth/interactions/')).toBe(true);
      expect(url.includes('/bff')).toBe(false);
    });
  });

  it('calls only public tenant account endpoints for registration and password recovery policies', async () => {
    httpClientMock.getNoAuth.mockResolvedValue({});

    await getPublicRegistrationPolicy('master');
    await getPublicTenantLoginPolicy('master');

    const urls = requestedUrls();
    expect(urls).toEqual(['/master/registration/policy', '/master/auth/login/policy']);
    urls.forEach((url) => {
      expect(url.includes('/bff')).toBe(false);
    });
  });

  it('keeps every authentication page and route module free of management BFF imports', () => {
    AUTH_PAGE_SOURCES.forEach((source) => {
      const specifiers = Array.from(readSource(source).matchAll(MODULE_SPECIFIER_PATTERN), (match) => match[1]);
      specifiers.forEach((specifier) => {
        const forbidden = FORBIDDEN_SPECIFIERS.some((pattern) => pattern.test(specifier));
        expect(forbidden, `${source} 不得引用管理端模块 ${specifier}`).toBe(false);
      });
    });
  });

  it('keeps every authentication page and route module free of /bff request targets', () => {
    AUTH_PAGE_SOURCES.forEach((source) => {
      expect(readSource(source).includes('/bff'), `${source} 不得发起 /bff/** 请求`).toBe(false);
    });
  });

  it('keeps MFA enrollment material inside the interaction context', () => {
    const verification = readSource('src/views/oauth/verification/index.vue');

    expect(verification).toContain('getAuthorizationTotpEnrollment');
    expect(verification).toContain('@/utils/oauth-interaction');
  });
});
