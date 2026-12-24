/**
 * 租户 Passkey RP 配置（平台管理员维护，租户只读）。
 *
 * <p>数据库 `tenant_passkey_config` 是唯一来源。可选 rp_id / origin 候选由服务端从部署可信域派生，
 * 页面只能在这些候选中选择，不提供自由输入域名的入口。</p>
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';

const BASE = '/admin/platform/passkey-rp-config';

export interface TenantPasskeyRpConfigView {
  tenantId: string;
  tenantName?: string;
  enabled: boolean;
  rpId?: string;
  origins: string[];
  version?: number;
  rpIdLocked: boolean;
  allowedRpIds: string[];
  allowedOrigins: string[];
}

export interface TenantPasskeyRpConfigQuery {
  tenantId?: string;
  tenantName?: string;
}

export interface TenantPasskeyRpConfigSaveCommand {
  tenantId: string;
  enabled: boolean;
  rpId: string;
  origins: string[];
  version?: number;
}

export function pageTenantPasskeyRpConfig(pageParam: PageParam, queryParam: TenantPasskeyRpConfigQuery) {
  return httpClient.post<PageRecord<TenantPasskeyRpConfigView>>({
    url: `${BASE}/page`,
    params: pageParam,
    data: queryParam,
  });
}

export function getTenantPasskeyRpConfig(tenantId: string) {
  return httpClient.get<TenantPasskeyRpConfigView>({ url: `${BASE}/detail`, params: { tenantId } });
}

export function saveTenantPasskeyRpConfig(data: TenantPasskeyRpConfigSaveCommand) {
  return httpClient.post<boolean>({ url: `${BASE}/save`, data });
}
