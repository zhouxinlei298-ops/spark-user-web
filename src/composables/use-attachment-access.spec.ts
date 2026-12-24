import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { getAttachmentAccess } from '@/api/attachment';
import { getAttachmentDownloadUrl, getAttachmentReferenceId, toDirectAttachmentUrl } from '@/utils/attachment';
import { useAttachmentAccess } from './use-attachment-access';

vi.mock('@/api/attachment', () => ({
  getAttachmentAccess: vi.fn(),
}));

vi.mock('@/utils/file-upload', () => ({
  bffAdminAction: (path: string) => `/bff/admin${path}`,
}));

const mockedGetAttachmentAccess = vi.mocked(getAttachmentAccess);

describe('useAttachmentAccess', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects unknown references instead of exposing them as image URLs', async () => {
    const source = ref('not-a-attachment-reference');
    const scope = effectScope();
    const access = scope.run(() => useAttachmentAccess(source));

    await vi.waitFor(() => expect(access?.url.value).toBe(''));
    expect(mockedGetAttachmentAccess).not.toHaveBeenCalled();
  });

  it('parses stable references and refreshes after cache expiry', async () => {
    expect(getAttachmentReferenceId(' attachment:123 ')).toBe('123');

    const source = ref('attachment:123');
    mockedGetAttachmentAccess
      .mockResolvedValueOnce({ attachmentId: 123, url: 'signed-url-one', expiresAt: Date.now() + 5000 })
      .mockResolvedValueOnce({ attachmentId: 123, url: 'signed-url-two', expiresAt: Date.now() + 5000 });

    const scope = effectScope();
    const first = scope.run(() => useAttachmentAccess(source));
    await vi.advanceTimersByTimeAsync(0);
    expect(first?.url.value).toBe('signed-url-one');

    await vi.advanceTimersByTimeAsync(6000);
    source.value = '';
    await vi.advanceTimersByTimeAsync(0);
    source.value = 'attachment:123';
    await vi.advanceTimersByTimeAsync(0);
    expect(first?.url.value).toBe('signed-url-two');
    expect(mockedGetAttachmentAccess).toHaveBeenCalledTimes(2);
  });
});

describe('generic attachment URLs', () => {
  it('uses the session-authenticated download endpoint for every stable attachment type', () => {
    expect(getAttachmentDownloadUrl('attachment:456')).toBe('/bff/admin/platform/attachments/download?id=456');
    expect(getAttachmentDownloadUrl('/files/report.docx')).toBe('/files/report.docx');
    expect(getAttachmentDownloadUrl('not-a-attachment-reference')).toBe('');
  });

  it('keeps legacy file models readable without treating unknown text as a URL', () => {
    expect(toDirectAttachmentUrl('[{"fileId":"8","fileUrl":"https://example.com/a.zip"}]')).toBe('https://example.com/a.zip');
    expect(toDirectAttachmentUrl('quarterly-report.docx')).toBe('');
  });
});
