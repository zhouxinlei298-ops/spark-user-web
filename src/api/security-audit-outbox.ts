/**
 * 安全审计 Outbox API。
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { SecurityAuditOutboxMetrics } from '@/types/api';

export type { SecurityAuditOutboxMetrics } from '@/types/api';

const BASE = '/admin/platform/security-audit-outbox';

/**
 * 查询安全审计 Outbox 数据库状态快照。
 *
 * 响应只包含低基数状态计数，不包含事件内容或敏感字段。
 */
export function getSecurityAuditOutboxMetrics() {
  return httpClient.get<SecurityAuditOutboxMetrics>({ url: `${BASE}/metrics` });
}
