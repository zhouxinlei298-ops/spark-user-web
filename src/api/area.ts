/**
 * 地区管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';

const api = {
  tree: '/admin/area/tree',
  delete: '/admin/area/delete',
  getByCode: '/admin/area/getByCode',
};

export function tree(param: any) {
  return httpClient.get<any>({ url: api.tree, params: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function getByCode(param: any) {
  return httpClient.get<any>({ url: api.getByCode, params: param });
}
