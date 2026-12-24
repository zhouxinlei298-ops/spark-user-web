/**
 * 数据源api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { HttpDataSourceConfig } from '@sparkzxl/ui-components';

export function sendHttpReq(param: HttpDataSourceConfig) {
  const jsonData = param.parameter ?? {};
  if (param.method === 'get') {
    return httpClient.get<any>({ url: param.url, params: jsonData });
  }
  return httpClient.post<any>({ url: param.url, data: jsonData });
}
