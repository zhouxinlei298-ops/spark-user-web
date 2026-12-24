import { ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { getAttachmentAccess } from '@/api/attachment';
import { getAttachmentReferenceId, toDirectAttachmentUrl } from '@/utils/attachment';

const EXPIRY_MARGIN_MS = 5_000;
const DEFAULT_TTL_MS = 30_000;

type CacheEntry = {
  url?: string;
  expiresAt?: number;
  pending?: Promise<string>;
};

/** 同一附件地址在页面间复用，避免多个头像同时触发相同的 access-url 请求。 */
const accessCache = new Map<string, CacheEntry>();

const expiryTime = (access: { expiresAt?: number } | undefined): number => {
  const expiresAt = Number(access?.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt <= 0) return Date.now() + DEFAULT_TTL_MS;
  return expiresAt < 10_000_000_000 ? expiresAt * 1000 : expiresAt;
};

async function requestAccess(attachmentId: string): Promise<CacheEntry> {
  const entry: CacheEntry = accessCache.get(attachmentId) ?? {};
  accessCache.set(attachmentId, entry);
  if (entry.pending) return entry.pending.then(() => entry);

  const pending = (async () => {
    const access = await getAttachmentAccess(attachmentId);
    const url = access?.url || '';
    if (!url) throw new Error('Attachment access URL is empty');
    entry.url = url;
    entry.expiresAt = expiryTime(access);
    return url;
  })();

  entry.pending = pending;
  try {
    await pending;
  } catch (error) {
    if (accessCache.get(attachmentId) === entry) accessCache.delete(attachmentId);
    throw error;
  } finally {
    if (entry.pending === pending) entry.pending = undefined;
  }
  return entry;
}

/**
 * 把持久化附件引用解析成浏览器可直接使用的 URL。
 *
 * 附件引用不会直接交给 `<img>`；短期地址过期或加载失败时调用 `refresh()` 重新换取。
 */
export function useAttachmentAccess(source: MaybeRefOrGetter<string | undefined>) {
  const url = ref('');
  const loading = ref(false);
  let requestNo = 0;

  const load = async (force = false) => {
    const reference = toValue(source);
    const id = getAttachmentReferenceId(reference);
    if (!id) {
      url.value = toDirectAttachmentUrl(reference);
      return;
    }

    const cached = accessCache.get(id);
    const fresh = cached?.url && (!cached.expiresAt || cached.expiresAt > Date.now() + EXPIRY_MARGIN_MS);
    if (!force && fresh) {
      url.value = cached?.url || '';
      return;
    }

    const requestId = requestNo + 1;
    requestNo = requestId;
    loading.value = true;
    try {
      const entry = await requestAccess(id);
      if (requestId === requestNo) url.value = entry.url || '';
    } catch {
      if (requestId === requestNo) url.value = '';
    } finally {
      if (requestId === requestNo) loading.value = false;
    }
  };

  const refresh = () => load(true);

  watch(
    () => toValue(source),
    () => {
      requestNo += 1;
      loading.value = false;
      load().catch(() => undefined);
    },
    { immediate: true },
  );

  return { url, loading, refresh };
}
