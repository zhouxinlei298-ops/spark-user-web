/**
 * 用户管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';

const api = {
  treeList: '/admin/menu/treeList',
  menuList: '/admin/menu/list',
  getById: '/admin/menu/getById',
  save: '/admin/menu/save',
  update: '/admin/menu/update',
  delete: '/admin/menu/delete',
  exportMenuJson: '/admin/menu/export',
};

export function treeList(queryParam: any) {
  return httpClient.get<any>({ url: api.treeList, params: queryParam });
}

export function menuList(queryParam: any) {
  return httpClient.post<any>({ url: api.menuList, data: queryParam });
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

export function getById(param: any) {
  return httpClient.get<any>({ url: api.getById, params: param });
}

export function exportMenuJson(queryParam: any) {
  return httpClient.downloadFile({ url: api.exportMenuJson, method: 'post', data: queryParam });
}
