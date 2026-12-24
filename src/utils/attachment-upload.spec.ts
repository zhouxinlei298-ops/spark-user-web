import { describe, expect, it } from 'vitest';
import { normalizeAttachmentUploadResponse } from './attachment-upload';

describe('normalizeAttachmentUploadResponse', () => {
  it('keeps attachmentReference for persistence and fileUrl only for preview', () => {
    const result = normalizeAttachmentUploadResponse(
      {
        code: 200,
        message: 'ok',
        result: {
          fileId: 123,
          attachmentReference: 'attachment:123',
          originalFileName: 'avatar.png',
          fileUrl: 'https://oss/avatar.png',
          size: 12,
        },
      },
      { name: 'local.png' },
    );

    expect(result).toEqual({
      success: true,
      message: 'ok',
      data: {
        fileId: '123',
        attachmentReference: 'attachment:123',
        originalFileName: 'avatar.png',
        fileUrl: 'attachment:123',
        previewUrl: 'https://oss/avatar.png',
        objectName: undefined,
        md5: undefined,
        size: 12,
      },
    });
  });

  it('builds the stable reference from fileId for compatibility', () => {
    const result = normalizeAttachmentUploadResponse(
      { code: 200, result: { fileId: '456', originalFileName: 'a.png', fileUrl: 'https://oss/a.png' } },
      { name: 'a.png' },
    );

    expect(result.data?.attachmentReference).toBe('attachment:456');
    expect(result.data?.fileUrl).toBe('attachment:456');
  });

  it('rejects responses without a stable reference', () => {
    expect(normalizeAttachmentUploadResponse({ code: 200, result: { fileUrl: 'https://oss/a.png' } }, { name: 'a.png' }).success).toBe(
      false,
    );
  });
});
