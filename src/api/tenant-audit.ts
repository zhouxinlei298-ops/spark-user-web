import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';
import type { TenantAuditQuery, TenantAuditRecord } from '@/types/api';

export type { TenantAuditQuery, TenantAuditRecord } from '@/types/api';

export function pageTenantAudit(pageParam: PageParam, queryParam: TenantAuditQuery) {
  return httpClient.post<PageRecord<TenantAuditRecord>>({
    url: '/admin/operate-log/page',
    params: pageParam,
    data: queryParam,
  });
}
