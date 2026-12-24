import { httpClient } from '@sparkzxl/ui-components';
import type { IamObservabilityEventQuery, IamObservabilityEventVO, PageResult } from '@/types/api';

export type { IamObservabilityEventQuery, IamObservabilityEventVO, PageResult } from '@/types/api';

const BASE = '/admin/observability/iam-observability-event';

export function pageIamObservabilityEvents(current: number, size: number, data: IamObservabilityEventQuery) {
  return httpClient.post<PageResult<IamObservabilityEventVO>>({ url: `${BASE}/page`, params: { current, size }, data });
}

export function getIamObservabilityEvent(id: number) {
  return httpClient.get<IamObservabilityEventVO>({ url: `${BASE}/getById`, params: { id } });
}
