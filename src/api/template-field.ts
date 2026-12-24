/**
 * 扩展属性字段api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  fieldList: '/admin/template_field/list',
  page: '/admin/template_field/page',
  delete: '/admin/template_field/delete',
  save: '/admin/template_field/save',
  update: '/admin/template_field/update',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(queryParam: any) {
  return httpClient.post<any[]>({ url: api.fieldList, data: queryParam });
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
