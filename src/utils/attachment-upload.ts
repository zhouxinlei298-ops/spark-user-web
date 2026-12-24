import type { UploadAdapterResult } from '@sparkzxl/ui-components';
import type { UploadFileModel } from '@sparkzxl/shared-types';

export type AttachmentUploadModel = UploadFileModel & {
  attachmentReference?: string;
};

export type AttachmentUploadResult = Omit<UploadAdapterResult, 'data'> & {
  data?: AttachmentUploadModel;
};

type AttachmentUploadPayload = {
  attachmentReference?: unknown;
  fileId?: unknown;
  originalFileName?: unknown;
  fileUrl?: unknown;
  objectName?: unknown;
  md5?: unknown;
  size?: unknown;
};

const ATTACHMENT_REFERENCE = /^attachment:([A-Za-z0-9_-]+)$/;

const readReferenceId = (value: unknown): string => ATTACHMENT_REFERENCE.exec(String(value ?? '').trim())?.[1] ?? '';

const readPayload = (response: unknown): AttachmentUploadPayload => {
  if (!response || typeof response !== 'object') return {};
  const envelope = response as Record<string, unknown>;
  const hasEnvelope = typeof envelope.code === 'number' || typeof envelope.success === 'boolean';
  const payload = hasEnvelope ? envelope.result : response;
  return payload && typeof payload === 'object' ? (payload as AttachmentUploadPayload) : {};
};

/**
 * Apollo User Center 上传演练适配器。
 *
 * 服务端返回短期 `fileUrl` 的同时返回 `attachmentReference`；这里把后者作为持久化值，
 * 前者只留给当前渲染，避免签名 URL 意外落库。
 */
export function normalizeAttachmentUploadResponse(response: unknown, file: { name: string }): AttachmentUploadResult {
  const payload = readPayload(response);
  const successCode = typeof (response as { code?: unknown })?.code === 'number' ? Number((response as { code?: number }).code) : 200;
  const reference = String(payload.attachmentReference ?? '').trim();
  const fileId = String(payload.fileId ?? '').trim() || readReferenceId(reference);
  const normalizedReference = reference || (fileId ? `attachment:${fileId}` : '');
  const shortLivedUrl = String(payload.fileUrl ?? '').trim();

  if (
    !normalizedReference ||
    (typeof (response as { success?: unknown })?.success === 'boolean' && (response as { success?: boolean }).success !== true)
  ) {
    return {
      success: false,
      message: String((response as { message?: unknown })?.message || '上传失败'),
    };
  }

  return {
    success: successCode === 200,
    message: typeof (response as { message?: unknown })?.message === 'string' ? (response as { message?: string }).message : undefined,
    data: {
      fileId,
      attachmentReference: normalizedReference,
      originalFileName: String(payload.originalFileName || file.name || '未知文件'),
      // v-model=url 场景用它输出稳定引用；短期地址只进 previewUrl。
      fileUrl: normalizedReference,
      previewUrl: shortLivedUrl,
      objectName: payload.objectName ? String(payload.objectName) : undefined,
      md5: payload.md5 ? String(payload.md5) : undefined,
      size: payload.size === undefined || payload.size === null ? undefined : Number(payload.size),
    },
  };
}
