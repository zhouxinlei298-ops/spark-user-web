/**
 * Scope 扩展声明映射器 api 接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type { ScopeClaimMapperRecord } from '@/types/api';

export type { ClaimSourceType, ScopeClaimMapperRecord } from '@/types/api';

const api = {
  page: '/admin/platform/scope-claim-mapper/page',
  list: '/admin/platform/scope-claim-mapper/list',
  save: '/admin/platform/scope-claim-mapper/save',
  update: '/admin/platform/scope-claim-mapper/update',
  delete: '/admin/platform/scope-claim-mapper/delete',
  getById: '/admin/platform/scope-claim-mapper/getById',
};

/** 来源类型 */
export function page(pageParam: PageParam, queryParam: Partial<ScopeClaimMapperRecord>) {
  return httpClient.post<PageRecord<ScopeClaimMapperRecord>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(queryParam: Partial<ScopeClaimMapperRecord>) {
  return httpClient.post<ScopeClaimMapperRecord[]>({ url: api.list, data: queryParam });
}

export function save(param: Partial<ScopeClaimMapperRecord>) {
  return httpClient.post<any>({ url: api.save, data: param });
}

export function update(param: Partial<ScopeClaimMapperRecord>) {
  return httpClient.post<any>({ url: api.update, data: param });
}

export function getById(param: any) {
  return httpClient.get<any>({ url: api.getById, params: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}
