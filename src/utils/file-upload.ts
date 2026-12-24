import { getBffCsrfToken } from '@/utils/bff-session';
import type { UploadFileValueFormat } from '@sparkzxl/shared-types';

const BASE_API = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '');

/**
 * 拼接 BFF 代管的 admin 接口地址，供**原生请求**（上传 XHR 等）使用。
 *
 * 为什么不能直接写 `/admin/xxx`：`components/http-client.ts` 里的 `toManagementApiUrl`
 * 只作用于 axios 请求。上传走原生 XHR，绕过该 hook，直接请求 `/admin/**`
 * 会绕过 BFF 会话与 CSRF，被授权服务器拒绝（401）。
 */
export function bffAdminAction(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_API}/bff/admin${normalized}`;
}

/**
 * 拼接 BFF 自服务接口地址（A-24：`/bff/me/**` → `/me/**`），供**原生请求**使用。
 *
 * 与 `bffAdminAction` 同理：上传走原生 XHR，绕过 `toManagementApiUrl` hook，
 * 必须显式落 BFF 会话 + CSRF 代理路由；`/me/**` 面由授权服务器自服务边界保护。
 */
export function bffSelfServiceAction(path: string): string {
  const normalized = path.startsWith('/me/') ? path : `/me/${path.replace(/^\//, '')}`;
  return `${BASE_API}/bff${normalized}`;
}

/** 普通文件上传地址（SpFileUpload / ImportModal 的统一入口） */
export const FILE_UPLOAD_ACTION = bffAdminAction('/file_operate/upload');

/**
 * 上传请求头：只带 BFF CSRF。
 *
 * 会话由 Cookie 承载，不叠加 Bearer / tenantId——
 * 组件传了 `getHeaders` 就完全由此决定，不会再有默认鉴权头。
 */
export function fileUploadHeaders(): Record<string, string> {
  const csrfToken = getBffCsrfToken();
  return csrfToken ? { 'X-CSRF-Token': csrfToken } : {};
}

/**
 * 本应用上传字段的默认值契约。
 *
 * 头像、应用图标等字段在库里都是 URL 字符串，所以默认 `url`；需要提交模型 JSON 的字段
 * （配置驱动表单）在字段配置里用 `fileValueFormat` 显式覆盖。
 */
export const FILE_UPLOAD_VALUE_FORMAT: UploadFileValueFormat = 'url';

/**
 * 公开展示资源（应用图标等）的统一上传地址：走租户资产机制，
 * 响应是同源公开路径，不是短期签名地址，适合落库到 logoUri 等公开 URL 字段。
 */
export const PUBLIC_ASSET_UPLOAD_ACTION = bffAdminAction('/tenant/auth-page-assets');

/**
 * 公开资源上传响应契约：assetId 映射为 fileId，地址固定为 `/public/auth-assets/{id}`。
 */
export const publicAssetResponseContract = {
  envelope: 'sparkzxl' as const,
  dataPath: 'result',
  fieldMap: { fileId: 'assetId' },
  fileUrlTemplate: '/public/auth-assets/{fileId}',
} as const;
