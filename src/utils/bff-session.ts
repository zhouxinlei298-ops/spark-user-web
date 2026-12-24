import type { PersonalInfo } from '@/types/api';

let csrfToken = '';

/**
 * `/bff/session` 的响应结构。
 *
 * 响应体现在由服务端按「身份声明 + 个人资料增强 + 前端会话字段」拼装，因此同一个语义可能出现两种命名：
 *
 * - OIDC 声明使用蛇形命名（`sub` / `preferred_username` / `phone_number` / `tenant_id` / `picture`），
 *   这部分由 `AuthenticatedIdentity.claims()` 直接下发，始终存在；
 * - 个人资料增强使用驼峰命名（`id` / `phoneNumber` / `tenantId` / `avatar`），
 *   只有当 BFF 成功透传 `/me/info` 时才会覆盖同名声明。
 *
 * 另外，`email` 与 `phone_number` 属于受保护字段，服务端下发的是脱敏值（如 `z***@163.com`、`188****0664`），
 * 回传相同掩码时后端会保留原密文，前端不得自行改写这两个值。
 */
export interface BffSessionPayload {
  // —— OIDC 身份声明（蛇形命名） ——
  sub?: unknown;
  preferred_username?: unknown;
  name?: unknown;
  nickname?: unknown;
  email?: unknown;
  email_verified?: unknown;
  phone_number?: unknown;
  phone_number_verified?: unknown;
  gender?: unknown;
  birthdate?: unknown;
  picture?: unknown;
  address?: unknown;
  tenant_id?: unknown;
  userType?: unknown;
  userTypeName?: unknown;
  // —— 个人资料增强字段（驼峰命名） ——
  id?: unknown;
  userCode?: unknown;
  /** 旧版 BFF 兼容字段；当前响应只下发 `preferred_username`。 */
  username?: unknown;
  phoneNumber?: unknown;
  avatar?: unknown;
  createdAt?: unknown;
  canSwitchTenant?: unknown;
  // —— 前端会话字段 ——
  csrf_token?: unknown;
  can_switch_tenant?: unknown;
  [key: string]: unknown;
}

function firstText(...values: unknown[]): string | undefined {
  const value = values.find((item) => (typeof item === 'string' && item.trim() !== '') || typeof item === 'number');
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number') {
    return String(value);
  }
  return undefined;
}

/**
 * 把 `/bff/session` 响应归一化为前端统一使用的驼峰资料结构。
 *
 * <p>登录账号优先采用 OIDC `preferred_username`，仅对旧版响应回退到 `username`。</p>
 */
export function toPersonalInfo(session: BffSessionPayload | undefined): PersonalInfo {
  const payload = session || {};
  return {
    id: firstText(payload.id, payload.sub),
    userCode: firstText(payload.userCode),
    username: firstText(payload.preferred_username, payload.username),
    nickname: firstText(payload.nickname),
    name: firstText(payload.name),
    gender: firstText(payload.gender),
    phoneNumber: firstText(payload.phoneNumber, payload.phone_number),
    email: firstText(payload.email),
    emailVerified: payload.email_verified === true,
    birthdate: firstText(payload.birthdate),
    // 附件新契约：数组形态（稳定引用+刷新短期地址）原样透传；旧字符串引用仍走 firstText
    avatar: Array.isArray(payload.avatar)
      ? (payload.avatar as unknown as PersonalInfo['avatar'])
      : firstText(payload.avatar, payload.picture),
    address: firstText(payload.address),
    phoneNumberVerified: payload.phone_number_verified === true,
    tenantId: firstText(payload.tenantId, payload.tenant_id),
    userType: firstText(payload.userType),
    userTypeName: firstText(payload.userTypeName),
    createdAt: firstText(payload.createdAt),
    canSwitchTenant: payload.can_switch_tenant === true || payload.canSwitchTenant === true,
  };
}

export function setBffCsrfToken(value?: string): void {
  csrfToken = value || '';
}

export function getBffCsrfToken(): string {
  return csrfToken;
}

export function clearBffSession(): void {
  csrfToken = '';
}

export function isBffUnauthorized(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const value = error as { status?: number; response?: { status?: number } };
  return (value.status ?? value.response?.status) === 401;
}
