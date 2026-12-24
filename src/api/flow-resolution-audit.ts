/**
 * Flow 解析审计 API
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { FlowResolutionAuditDTO, FlowResolutionAuditVO, PageResult } from '@/types/api';

export type { FlowResolutionAuditDTO, FlowResolutionAuditVO, PageResult } from '@/types/api';

const BASE = '/admin/platform/flow-resolution-audit';

export function pageFlowResolutionAudit(current: number, size: number, data: FlowResolutionAuditDTO) {
  return httpClient.post<PageResult<FlowResolutionAuditVO>>({ url: `${BASE}/page`, params: { current, size }, data });
}

export function listFlowResolutionAudit(data: FlowResolutionAuditDTO) {
  return httpClient.post<FlowResolutionAuditVO[]>({ url: `${BASE}/list`, data });
}

export function getFlowMetrics() {
  return httpClient.get<Record<string, number>>({ url: '/admin/platform/auth-flows/metrics' });
}
