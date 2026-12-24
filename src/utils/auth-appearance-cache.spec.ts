import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCachedAppearance, saveCachedAppearance } from './auth-appearance-cache';

const appearance = {
  version: 3,
  schemaVersion: '2026-09',
  resolvedPage: 'LOGIN',
  // 夹具：租户自定义品牌色（任意值即可，避免与平台主色字面量相同触发主色硬编码门禁）。
  tokens: { primaryColor: '#0F7B6C' },
  layout: { variant: 'PORTAL_FORM', background: { kind: 'PRESET', preset: 'PORTAL_BLUE' } },
  slots: {},
};

/** vitest 运行在 node 环境：用内存 Map 模拟 sessionStorage（生产代码只依赖 get/set/remove/clear）。 */
function stubSessionStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  });
  return store;
}

describe('auth page appearance session cache', () => {
  beforeEach(() => {
    stubSessionStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('round-trips a custom appearance and marks it fresh within the ttl', () => {
    saveCachedAppearance('tenant-a', appearance);

    const cached = loadCachedAppearance('tenant-a');
    expect(cached?.appearance).toEqual(appearance);
    expect(cached?.fresh).toBe(true);
  });

  it('caches the platform-default sentinel so unbranded tenants skip refetch too', () => {
    saveCachedAppearance('tenant-b', null);

    const cached = loadCachedAppearance('tenant-b');
    expect(cached?.appearance).toBeNull();
    expect(cached?.fresh).toBe(true);
  });

  it('returns stale entries so callers can render-then-refresh', () => {
    sessionStorage.setItem('auth-appearance:tenant-c', JSON.stringify({ savedAt: Date.now() - 11 * 60 * 1000, appearance }));

    const cached = loadCachedAppearance('tenant-c');
    expect(cached?.appearance).toEqual(appearance);
    expect(cached?.fresh).toBe(false);
  });

  it('ignores malformed payloads instead of throwing', () => {
    sessionStorage.setItem('auth-appearance:bad', 'not-json');
    sessionStorage.setItem('auth-appearance:shape', JSON.stringify({ savedAt: 'x', appearance: 3 }));

    expect(loadCachedAppearance('bad')).toBeUndefined();
    expect(loadCachedAppearance('shape')).toBeUndefined();
    expect(loadCachedAppearance('missing')).toBeUndefined();
  });
});
