/**
 * 平台 OSS 管理选项的数据字典契约。
 *
 * 用途、供应商类型和消费服务统一由 sys_dict 维护；管理页面不内置业务目录。
 */
import { listDictOptionsByDataTypes, type SelectOption } from '@/api/dict';
import type { OssPurpose } from '@/api/oss-storage';

export const OSS_PURPOSE_DICT_TYPE = 'oss_purpose';
export const OSS_CLIENT_TYPE_DICT_TYPE = 'oss_client_type';
export const OSS_SERVICE_DICT_TYPE = 'oss_service_code';

export type OssDictionaryOptions = {
  purpose: SelectOption[];
  clientType: SelectOption[];
  service: SelectOption[];
};

export const EMPTY_OSS_DICTIONARY_OPTIONS: OssDictionaryOptions = {
  purpose: [],
  clientType: [],
  service: [],
};

export async function listOssDictionaryOptions() {
  const groups = await listDictOptionsByDataTypes([OSS_PURPOSE_DICT_TYPE, OSS_CLIENT_TYPE_DICT_TYPE, OSS_SERVICE_DICT_TYPE]);
  return {
    purpose: groups[OSS_PURPOSE_DICT_TYPE] || [],
    clientType: groups[OSS_CLIENT_TYPE_DICT_TYPE] || [],
    service: groups[OSS_SERVICE_DICT_TYPE] || [],
  };
}

export function optionLabel(options: SelectOption[], value?: string | null) {
  return options.find((item) => item.value === value)?.label || value || '';
}

export function toValueOptions(options: SelectOption[]) {
  return options.map((item) => ({ value: String(item.value), label: String(item.label) }));
}

export type { OssPurpose };
