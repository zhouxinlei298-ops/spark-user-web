import type { UploadFileModel } from '@sparkzxl/shared-types';
import { bffAdminAction } from '@/utils/file-upload';

const ATTACHMENT_REFERENCE = /^attachment:([1-9][0-9]{0,19})$/;

/** 从持久化引用中提取附件 ID；不接受路径、控制字符或非数字 ID。 */
export function getAttachmentReferenceId(reference?: string): string {
  return ATTACHMENT_REFERENCE.exec((reference ?? '').trim())?.[1] ?? '';
}

/**
 * 兼容历史脏值：早期字段可能存直接地址或文件模型 JSON。
 *
 * 新数据不应使用该函数落库；这里只用于读取旧数据时的展示兜底。
 */
export function toDirectAttachmentUrl(reference?: string): string {
  const value = (reference ?? '').trim();
  if (!value) return '';
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('/')) return value;
  if (!value.startsWith('[') && !value.startsWith('{')) return '';

  try {
    const parsed: unknown = JSON.parse(value.startsWith('{') ? `[${value}]` : value);
    const first = (Array.isArray(parsed) ? parsed[0] : parsed) as UploadFileModel | undefined;
    return first?.previewUrl || first?.fileUrl || '';
  } catch {
    return '';
  }
}

/**
 * 从「字符串引用或结构化附件」字段中归一化出持久化引用。
 *
 * 结构化值只取第一项：稳定引用优先，缺失时回退可直接展示的地址；
 * 结果交给 {@link useAttachmentAccess} / {@link getAttachmentDownloadUrl} 继续解析。
 */
export function toAttachmentReference(value?: string | UploadFileModel[] | null): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value.trim() || undefined;
  const first = value[0];
  if (!first) return undefined;
  return first.attachmentReference?.trim() || first.previewUrl || first.fileUrl || undefined;
}

/**
 * 解析成适合文件下载的地址。
 *
 * 稳定引用走 BFF 会话鉴权下载，避免签名地址在用户停留页面期间过期；
 * 历史 URL 原样返回，由后端/OSS 自身的访问策略控制。
 */
export function getAttachmentDownloadUrl(reference?: string): string {
  const value = (reference ?? '').trim();
  const attachmentId = getAttachmentReferenceId(value);
  if (attachmentId) {
    return bffAdminAction(`/platform/attachments/download?id=${encodeURIComponent(attachmentId)}`);
  }
  return toDirectAttachmentUrl(value);
}
