import type { AuthPageAppearance } from '@/api/public-auth';

/**
 * 认证页外观的 sessionStorage 缓存：
 * - 命中即先渲染上次外观，消除「默认品牌 → 租户品牌」的整页跳变（FOUC）；
 * - TTL 内不再重拉公开 policy，登录链路页间导航零额外请求；
 * - 超期仍先用缓存渲染、后台刷新，品牌变更最迟 TTL 后生效。
 * appearance 为 null 是「平台默认外观」的负缓存哨兵：未配品牌的租户同样免拉取。
 * 品牌发布是低频操作，10 分钟生效窗口可接受；sessionStorage 随标签页关闭自然清空。
 */
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_PREFIX = 'auth-appearance:';

interface CacheEntry {
  savedAt: number;
  /** null = 已确认该租户走平台默认外观（policy 未下发 appearance）。 */
  appearance: AuthPageAppearance | null;
}

export interface CachedAuthPageAppearance {
  appearance: AuthPageAppearance | null;
  /** true = TTL 内，调用方可跳过网络刷新。 */
  fresh: boolean;
}

export function loadCachedAppearance(tenant: string): CachedAuthPageAppearance | undefined {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + tenant);
    if (!raw) return undefined;
    const entry = JSON.parse(raw) as CacheEntry;
    if (!entry || typeof entry.savedAt !== 'number') return undefined;
    if (entry.appearance !== null && (typeof entry.appearance !== 'object' || !entry.appearance)) return undefined;
    return { appearance: entry.appearance, fresh: Date.now() - entry.savedAt < CACHE_TTL_MS };
  } catch {
    return undefined;
  }
}

export function saveCachedAppearance(tenant: string, appearance: AuthPageAppearance | null): void {
  try {
    const entry: CacheEntry = { savedAt: Date.now(), appearance };
    sessionStorage.setItem(CACHE_PREFIX + tenant, JSON.stringify(entry));
  } catch {
    // 存储不可用（隐私模式/配额满）时静默放弃，回到每次拉取。
  }
}
