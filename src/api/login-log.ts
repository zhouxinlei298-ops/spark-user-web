/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type { MyLoginLog } from '@/types/api';

const api = {
  page: '/admin/login-log/page',
  latest: '/me/login-logs/latest',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function latestMyLoginLogs() {
  return httpClient.get<MyLoginLog[]>({ url: api.latest });
}
