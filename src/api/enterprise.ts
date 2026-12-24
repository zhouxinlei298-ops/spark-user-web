/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/enterprise/page',
  save: '/admin/enterprise/save',
  update: '/admin/enterprise/update',
  delete: '/admin/enterprise/delete',
  refresh: '/admin/enterprise/enterpriseCache',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function enterpriseCache() {
  return httpClient.post<any>({ url: api.refresh, data: {} });
}
