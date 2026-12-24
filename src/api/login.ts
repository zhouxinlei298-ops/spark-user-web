/**
 * 登录api接口
 */
import { httpClient } from '@sparkzxl/ui-components';

export function setBffTenantContext(tenantId: string): Promise<void> {
  return httpClient.post<void>({
    url: '/bff/change-tenant',
    data: { tenantId },
    response: { skipUnwrap: true },
    error: { skipHandler: true, throwStandardError: true },
  });
}

/** 清理本地会话并返回受管的认证中心退出地址，不包含令牌。 */
export function initiateBffLogout(): Promise<{ logoutUri: string }> {
  return httpClient.post<{ logoutUri: string }>({
    url: '/bff/logout-oidc',
    response: { skipUnwrap: true },
    error: { skipHandler: true, throwStandardError: true },
  });
}
