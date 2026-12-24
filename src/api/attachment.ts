import { httpClient } from '@sparkzxl/ui-components';

export type AttachmentAccess = {
  attachmentId?: string | number;
  url?: string;
  expiresAt?: number;
};

/** 按稳定附件引用换取短期访问地址；BFF 会话与租户上下文由统一请求层处理。 */
export function getAttachmentAccess(attachmentId: string) {
  return httpClient.get<AttachmentAccess>({
    url: '/admin/platform/attachments/access-url',
    params: { id: attachmentId },
  });
}
