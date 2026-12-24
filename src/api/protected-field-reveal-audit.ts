/**
 * 受保护字段明文揭示审计 API
 *
 * 后端只暴露租户内只读分页查询；前端不提供 tenantId，也不提供删除入口。
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { PageResult, ProtectedFieldRevealAuditQuery, ProtectedFieldRevealAuditRecord } from '@/types/api';

export type { ProtectedFieldRevealAuditQuery, ProtectedFieldRevealAuditRecord } from '@/types/api';

const BASE = '/admin/protection/reveal-audit';

export function pageProtectedFieldRevealAudit(query: ProtectedFieldRevealAuditQuery = {}) {
  const { current = 1, size = 20, ...filters } = query;
  return httpClient.post<PageResult<ProtectedFieldRevealAuditRecord>>({
    url: `${BASE}/page`,
    data: { ...filters, current, size },
  });
}
