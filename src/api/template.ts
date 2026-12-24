/**
 * 扩展属性配置api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  fieldList: '/admin/template_field/list',
  page: '/admin/template/page',
  update: '/admin/template/update',
};

export function getTemplateFieldList(param: any) {
  return httpClient.post<any>({ url: api.fieldList, data: param });
}
export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function updateTemplate(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}
