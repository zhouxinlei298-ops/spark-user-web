/**
 * Flow 事件 outbox API
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { FlowEventOutboxDTO, FlowEventOutboxVO, PageResult } from '@/types/api';

export type { FlowEventOutboxDTO, FlowEventOutboxVO, PageResult } from '@/types/api';

const BASE = '/admin/platform/flow-event-outbox';

export function pageFlowEventOutbox(current: number, size: number, data: FlowEventOutboxDTO) {
  return httpClient.post<PageResult<FlowEventOutboxVO>>({ url: `${BASE}/page`, params: { current, size }, data });
}

export function listFlowEventOutbox(data: FlowEventOutboxDTO) {
  return httpClient.post<FlowEventOutboxVO[]>({ url: `${BASE}/list`, data });
}
