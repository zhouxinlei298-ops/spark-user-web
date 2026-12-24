/**
 * 全局Scope目录api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type { OauthScopeRecord } from '@/types/api';

export type { OauthScopeRecord } from '@/types/api';

const api = {
  page: '/admin/platform/oauth-scope/page',
  save: '/admin/platform/oauth-scope/save',
  update: '/admin/platform/oauth-scope/update',
  delete: '/admin/platform/oauth-scope/delete',
  getById: '/admin/platform/oauth-scope/getById',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function save(param: Partial<OauthScopeRecord>) {
  return httpClient.post<any>({ url: api.save, data: param });
}

export function update(param: Partial<OauthScopeRecord>) {
  return httpClient.post<any>({ url: api.update, data: param });
}

export function getById(param: any) {
  return httpClient.get<any>({ url: api.getById, params: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}
