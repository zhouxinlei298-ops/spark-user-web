import type { UploadFileModel } from '@sparkzxl/shared-types';
import { getAttachmentAccess } from '@/api/attachment';
import { getAttachmentDownloadUrl, getAttachmentReferenceId, toDirectAttachmentUrl } from '@/utils/attachment';

export type ChunkFileAccessPurpose = 'preview' | 'download';

/**
 * 组件会在 about:blank 新窗口中设置 location，相对地址无法解析，必须给出绝对地址。
 */
function toAbsoluteUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
  try {
    return new URL(url, origin).href;
  } catch {
    return url;
  }
}

/**
 * 上传组件「已上传文件列表」的访问解析（SpChunkUpload 的 resolveFileAccess）。
 *
 * - preview：按附件引用换取短期访问地址（绝对 URL，内联预览，每次点击都取新票据）
 * - download：走登录态下载端点（attachment 语义），并转为绝对 URL
 * - 历史直接地址：原样返回，由访问策略控制
 *
 * @param file    上传文件模型
 * @param purpose 访问用途
 * @return 浏览器可直接打开的地址
 */
export async function resolveChunkFileAccess(file: UploadFileModel, purpose: ChunkFileAccessPurpose): Promise<string> {
  const reference = file.attachmentReference || file.fileUrl || '';
  const attachmentId = getAttachmentReferenceId(reference) || getAttachmentReferenceId(file.fileUrl || '');
  if (attachmentId) {
    if (purpose === 'download') {
      return toAbsoluteUrl(getAttachmentDownloadUrl(`attachment:${attachmentId}`));
    }
    const access = await getAttachmentAccess(attachmentId);
    const url = access?.url || '';
    if (!url) {
      throw new Error('附件访问地址为空');
    }
    return toAbsoluteUrl(url);
  }
  const direct = toDirectAttachmentUrl(reference) || file.fileUrl || file.previewUrl || '';
  if (!direct) {
    throw new Error('附件访问地址为空');
  }
  return toAbsoluteUrl(direct);
}
