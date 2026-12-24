/**
 * 组织管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type { OrganizationVO } from '@/types/api';

export type { OrganizationVO } from '@/types/api';

const api = {
  page: '/admin/organization/page',
  tree: '/admin/organization/tree',
  save: '/admin/organization/save',
  update: '/admin/organization/update',
  getById: '/admin/organization/getById',
  delete: '/admin/organization/delete',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<OrganizationVO>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function tree(param?: any) {
  return httpClient.post<any>({ url: api.tree, data: param });
}

export function save(param: any) {
  return httpClient.post<any>({ url: api.save, data: param });
}

export function update(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}

export function getById(param: any) {
  return httpClient.get<OrganizationVO>({ url: api.getById, params: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}
