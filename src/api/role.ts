/**
 * 用户管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/role/page',
  delete: '/admin/role/delete',
  roleAuthorityList: '/admin/role_authority/resource',
  saveRoleAuthorityBatch: '/admin/role_authority/batch',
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

export function roleAuthorityList(param: any) {
  return httpClient.get<any>({ url: api.roleAuthorityList, params: param });
}

export function saveRoleAuthorityBatch(param: any) {
  return httpClient.post<any>({ url: api.saveRoleAuthorityBatch, data: param });
}
