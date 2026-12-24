/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/datasource-config/page',
  save: '/admin/datasource-config/save',
  update: '/admin/datasource-config/update',
  delete: '/admin/datasource-config/delete',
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
