/**
 * 工单管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/work-order/page',
  save: '/admin/work-order/save',
  update: '/admin/work-order/update',
  executeSQL: '/admin/work-order/executeSQLById',
  templateList: '/admin/work-order-template/list',
  templateFieldList: '/admin/work-order-template-field/list',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function save(param: any) {
  return httpClient.post<any>({ url: api.save, data: param });
}

export function update(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}

/**
 * 执行工单 SQL。
 *
 * 051：请求只携带 id 与执行人信息（mfaToken 死字段已删除）；步进证据由服务端守卫
 * 按请求参数重算哈希原子消费。错误呈现由 MFA 弹窗状态机承担，关闭全局 toast。
 */
export function executeSQL(data: { id: number; executorName: string; executorPhone?: string; verificationCode?: string }) {
  return httpClient.post<boolean>({ url: api.executeSQL, data, error: { skipHandler: true, throwStandardError: true } });
}

export function getTemplateList(param: any) {
  return httpClient.post<any>({ url: api.templateList, data: param });
}

export function getTemplateFieldList(param: any) {
  return httpClient.post<any>({ url: api.templateFieldList, data: param });
}

export function getExecuteTraceList(workOrderId: number) {
  return httpClient.get<any>({
    url: '/admin/work-order/execute-trace/listByWorkOrderId',
    params: { workOrderId },
  });
}
