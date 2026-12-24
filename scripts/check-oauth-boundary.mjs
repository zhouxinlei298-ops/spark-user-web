#!/usr/bin/env node
/**
 * 租户认证页与授权交互请求边界门禁。
 *
 * 背景（边界计划 §5.1 / §5.2 / §11.4-3）：`spark-user-web` 同时承载管理端与租户认证页。
 * 管理端走 `/api/bff/**`（BFF 会话、CSRF、`/bff/admin/**` 代理），租户认证页只允许走授权服务器的
 * `/oauth/interactions/**` 与公共租户账号接口。历史上「交互失效 → 前端回退 `/bff/login`」正是
 * 边界穿透，因此这里用两层断言把边界固定下来：
 *
 * 1. 静态断言（import 层）：认证页与认证请求层不得引用管理端 BFF 请求模块、管理端 Store、
 *    BFF 会话工具、管理端授权发起模块。
 * 2. 静态网络断言（请求目标层）：认证页与认证请求层出现的请求路径不得是 `/bff/**` 或 `/api/bff/**`。
 * 3. 可选真实浏览器网络断言：设置 `OAUTH_BOUNDARY_BASE_URL` 后打开真实认证页并抓取网络请求，
 *    出现 `/api/bff/**` 即失败（用于 Phase 5 本地演练留证）。
 *
 * 注意：注释（HTML 注释、块注释与行注释）在断言前会被原地掩码，因此文案里提到 `/bff/login`
 * 不会误判；`src/utils/oauth-authorization.ts` 是**管理端**授权发起模块，刻意不在本门禁范围内。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, relative } from 'node:path';

const require = createRequire(import.meta.url);
const root = process.cwd();
const sourceExtensions = new Set(['.vue', '.ts', '.tsx', '.js']);
const failures = [];
const warnings = [];
const summary = [];

/**
 * 租户认证面：认证页、认证请求层与租户认证路由模块。
 * 目录项会被递归展开，文件项必须存在（缺失即失败，避免目录改名后门禁静默失效）。
 */
const AUTH_SURFACE_ENTRIES = [
  'src/views/oauth',
  'src/utils/oauth-interaction.ts',
  'src/utils/oauth-protocol-error.ts',
  'src/utils/auth-page-appearance.ts',
  'src/api/public-auth.ts',
  'src/config/tenant-auth.config.ts',
  'src/router/modules/tenant-auth.ts',
  'src/router/modules/tenant-logout-confirm.ts',
  'src/router/modules/auth-error.ts',
];

/** 禁止在认证面出现的 import 目标（管理端专用模块）。 */
const FORBIDDEN_IMPORTS = [
  { pattern: /^@\/api\/bff/, reason: '管理端 BFF 请求模块' },
  { pattern: /^@\/utils\/bff-session$/, reason: 'BFF 会话工具' },
  { pattern: /^@\/utils\/management-api$/, reason: '管理端 API 前缀改写' },
  { pattern: /^@\/utils\/oauth-authorization$/, reason: '管理端 BFF 授权发起（含 /bff/login）' },
  { pattern: /^@\/store(\/|$)/, reason: '管理端 Store' },
  { pattern: /^@\/hooks\/user$/, reason: '管理端用户 Hook' },
  { pattern: /^@\/api\/user$/, reason: '管理端会话接口（/bff/session）' },
  { pattern: /^@\/api\/login$/, reason: '管理端登录/退出接口（/bff/**）' },
  { pattern: /^@\/api\/security-sessions$/, reason: 'BFF 会话安全接口（/bff/security/**）' },
  { pattern: /^@\/api\/tenant$/, reason: '管理端租户上下文接口（/bff/context-tenant）' },
];

/** import / export / require / 动态 import 的模块标识符。 */
const MODULE_SPECIFIER_PATTERN = /(?:from\s+|import\s*\(\s*|import\s+|require\(\s*)['"]([^'"]+)['"]/g;

/** 认证面请求目标不得出现的 BFF 路径。 */
const BFF_REQUEST_PATTERN = /\/bff(?=[/'"`?]|$)/g;

function walk(target) {
  if (!existsSync(target)) {
    return null;
  }
  const stat = statSync(target);
  if (!stat.isDirectory()) {
    // 单测自身会声明被禁止的路径字面量（例如断言 `/bff` 不得出现），因此门禁只扫生产源码。
    const isTestFile = /\.(spec|test)\.[cm]?[jt]sx?$/.test(target);
    return sourceExtensions.has(extname(target)) && !isTestFile ? [target] : [];
  }
  return readdirSync(target).flatMap((entry) => walk(join(target, entry)) ?? []);
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

/**
 * 把注释替换为等长空白：保留换行与字符位置，使行号与原文一致。
 *
 * @param text 源文件内容
 * @returns 掩码后的内容
 */
function maskComments(text) {
  const blank = (match) => match.replace(/[^\n]/g, ' ');
  return text
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(?<![:'"`\\])\/\/[^\n]*/g, blank);
}

function fail(file, line, message) {
  failures.push(`${relative(root, file)}:${line} ${message}`);
}

const coveredFiles = [];
for (const entry of AUTH_SURFACE_ENTRIES) {
  const files = walk(join(root, entry));
  if (files === null) {
    failures.push(`认证面清单项不存在：${entry}（目录改名后门禁会静默失效，必须同步维护）`);
    continue;
  }
  coveredFiles.push(...files);
}

let forbiddenImportCount = 0;
let bffRequestCount = 0;
for (const file of coveredFiles) {
  const raw = readFileSync(file, 'utf8');
  const masked = maskComments(raw);

  for (const match of masked.matchAll(MODULE_SPECIFIER_PATTERN)) {
    const specifier = match[1];
    const forbidden = FORBIDDEN_IMPORTS.find((item) => item.pattern.test(specifier));
    if (forbidden) {
      forbiddenImportCount += 1;
      fail(file, lineOf(masked, match.index ?? 0), `认证页不得引用${forbidden.reason}：${specifier}`);
    }
    if (specifier.startsWith('@/api/') && /bff/i.test(specifier)) {
      forbiddenImportCount += 1;
      fail(file, lineOf(masked, match.index ?? 0), `认证页不得引用 BFF 请求模块：${specifier}`);
    }
  }

  for (const match of masked.matchAll(BFF_REQUEST_PATTERN)) {
    bffRequestCount += 1;
    fail(
      file,
      lineOf(masked, match.index ?? 0),
      '认证页与认证请求层只能调用授权服务器接口（/oauth/interactions/** 或公共租户账号接口），不得发起 /bff/** 请求',
    );
  }
}

summary.push(
  `静态层：认证面 ${coveredFiles.length} 个文件，管理端 import ${forbiddenImportCount} 处，/bff/** 请求目标 ${bffRequestCount} 处`,
);

// 可选真实浏览器网络断言：设置 OAUTH_BOUNDARY_BASE_URL 后启用（Phase 5 演练留证）。
async function loadPlaywright() {
  const candidates = [process.env.OAUTH_BOUNDARY_PLAYWRIGHT_MODULE, 'playwright', 'playwright-core'].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      // 继续尝试下一个模块路径。
    }
  }
  return null;
}

async function runRuntimeCheck() {
  const baseUrl = process.env.OAUTH_BOUNDARY_BASE_URL;
  if (!baseUrl) {
    warnings.push('真实浏览器网络断言跳过：未设置 OAUTH_BOUNDARY_BASE_URL');
    return;
  }
  const playwright = await loadPlaywright();
  if (!playwright) {
    warnings.push('真实浏览器网络断言跳过：未找到 playwright/playwright-core（可用 OAUTH_BOUNDARY_PLAYWRIGHT_MODULE 指定模块路径）');
    return;
  }
  const pages = (
    process.env.OAUTH_BOUNDARY_PAGES ||
    '/auth/error,/tenant/master/auth/login,/tenant/master/auth/register,/tenant/master/auth/forgot-password,' +
      '/tenant/master/auth/consent,/tenant/master/auth/verification,/tenant/master/auth/logout-confirm'
  )
    .split(',')
    .map((page) => page.trim())
    .filter(Boolean);
  const browser = await playwright.chromium.launch({
    headless: true,
    executablePath: process.env.OAUTH_BOUNDARY_BROWSER_EXECUTABLE || undefined,
  });
  const page = await browser.newPage();
  const bffRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/bff/')) {
      bffRequests.push(`${page.url()} -> ${request.url()}`);
    }
  });

  try {
    for (const path of pages) {
      const url = new URL(path, baseUrl).toString();
      await page.goto(url, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(300);
    }
  } finally {
    await browser.close();
  }
  for (const request of bffRequests) {
    failures.push(`真实浏览器网络断言：认证页发起了 BFF 请求 ${request}`);
  }
  summary.push(`真实浏览器层：${pages.length} 个认证页，/api/bff/** 请求 ${bffRequests.length} 次`);
}

await runRuntimeCheck();

console.log('OAuth 边界门禁结果：');
summary.forEach((line) => console.log(`  - ${line}`));
warnings.forEach((line) => console.warn(`  ! ${line}`));
if (failures.length) {
  console.error('\nOAuth 边界门禁失败：');
  failures.forEach((line) => console.error(`  - ${line}`));
  process.exit(1);
}
console.log('\nOAuth 边界门禁通过。');
