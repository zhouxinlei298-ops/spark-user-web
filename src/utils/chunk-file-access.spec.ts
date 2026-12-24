import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAttachmentAccess } from '@/api/attachment';
import { getAttachmentDownloadUrl } from '@/utils/attachment';
import { resolveChunkFileAccess } from './chunk-file-access';

vi.mock('@/api/attachment', () => ({
  getAttachmentAccess: vi.fn(),
}));

const mockedAccess = vi.mocked(getAttachmentAccess);

describe('resolveChunkFileAccess', () => {
  beforeEach(() => {
    mockedAccess.mockReset();
  });

  it('preview 走 access-url 并返回绝对访问地址', async () => {
    mockedAccess.mockResolvedValue({
      attachmentId: '123',
      url: 'https://example.com/api/bff/admin/platform/attachments/access?id=123&expires=1&sig=s',
      expiresAt: 1797236548349,
    });
    const url = await resolveChunkFileAccess(
      { attachmentReference: 'attachment:123', fileUrl: 'attachment:123' } as never,
      'preview',
    );
    expect(mockedAccess).toHaveBeenCalledWith('123');
    expect(url).toContain('/attachments/access?id=123');
  });

  it('download 走登录态下载端点并绝对化（about:blank 窗口可解析）', async () => {
    vi.stubGlobal('window', { location: { origin: 'http://localhost:3000' } });
    try {
      const url = await resolveChunkFileAccess(
        { attachmentReference: 'attachment:123', fileUrl: 'attachment:123' } as never,
        'download',
      );
      expect(mockedAccess).not.toHaveBeenCalled();
      expect(url).toBe(`http://localhost:3000${getAttachmentDownloadUrl('attachment:123')}`);
      expect(url).toMatch(/^http:\/\/localhost:3000\/.*\/platform\/attachments\/download\?id=123$/);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('历史直接地址原样返回', async () => {
    const url = await resolveChunkFileAccess(
      { fileUrl: 'https://oss.example.com/a/b.png' } as never,
      'preview',
    );
    expect(url).toBe('https://oss.example.com/a/b.png');
  });

  it('无可用地址时抛错，由组件显示访问失败', async () => {
    await expect(resolveChunkFileAccess({} as never, 'preview')).rejects.toThrow();
  });
});
