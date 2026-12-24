/**
 * 用户管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  list: '/admin/resource/list',
  page: '/admin/resource/page',
  save: '/admin/resource/save',
  update: '/admin/resource/update',
  delete: '/admin/resource/delete',
};

export function list(queryParam: any) {
  return httpClient.post<any>({ url: api.list, data: queryParam });
}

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

export function save(param: any) {
  return httpClient.post<any>({ url: api.save, data: param });
}

export function update(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}
