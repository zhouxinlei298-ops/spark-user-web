/**
 * 数据词典api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/station-group/page',
  list: '/admin/station-group/list',
  getById: '/admin/station-group/getById',
  delete: '/admin/station-group/delete',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(queryParam: any) {
  return httpClient.post<any>({
    url: api.list,
    data: queryParam,
  });
}

export function getById(param: any) {
  return httpClient.get<any>({ url: api.getById, params: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}
