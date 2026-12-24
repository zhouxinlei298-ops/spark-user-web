/**
 * 数据词典api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';
import type { SelectOption } from '@sparkzxl/shared-types';
import type { DictCategory, DictSaveItem, DictVO } from '@/types/api';

export type { DictCategory, DictSaveItem, DictVO, SelectOption };

const api = {
  page: '/admin/dict/page',
  categoryList: '/admin/dict_category/list',
  deleteCategory: '/admin/dict_category/delete',
  listByDataTypes: '/admin/dict/listByDataTypes',
  deleteDict: '/admin/dict/delete',
  batchSaveDict: '/admin/dict/batch-save',
};

/** 字典项分页查询（服务端分页 + 服务端筛选：dataType / dataCode / dataName …） */
export function pageDict(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function dictCategoryList(param: any) {
  return httpClient.post<any>({ url: api.categoryList, data: param });
}

export function batchSaveDict(param: { dataType: string; dictList: DictSaveItem[] }) {
  return httpClient.post<boolean>({ url: api.batchSaveDict, data: param });
}

export function deleteCategory(param: any) {
  return httpClient.delete<any>({ url: api.deleteCategory, params: param });
}

export function listByDataTypes(dataTypes: string[]) {
  return httpClient.post<Record<string, DictVO[]>>({ url: api.listByDataTypes, data: { dataTypes } });
}

export async function listByDataType(param: any) {
  const dataType = param?.dataType;
  if (!dataType) {
    return [];
  }
  const dictGroupMap = await listByDataTypes([dataType]);
  return dictGroupMap?.[dataType] || [];
}

export function toDictSelectOptions(dictList: DictVO[] = []): SelectOption[] {
  return dictList.map((item) => ({
    key: item.id,
    label: item.dataName,
    value: item.dataValue,
  }));
}

export async function listDictOptionsByDataTypes(dataTypes: string[]) {
  const dictGroupMap = await listByDataTypes(dataTypes);
  return dataTypes.reduce<Record<string, SelectOption[]>>((optionMap, dataType) => {
    optionMap[dataType] = toDictSelectOptions(dictGroupMap?.[dataType] || []);
    return optionMap;
  }, {});
}

export function deleteDict(param: any) {
  return httpClient.delete<any>({ url: api.deleteDict, params: param });
}
