/**
 * 客户端配置漂移体检与一次性修复 API。
 *
 * <p>判定复用运行期同一套准入规则；修复分「生成计划 → 携带指纹执行」两步，页面不提供自由编辑域名的入口。</p>
 */
import { httpClient } from '@sparkzxl/ui-components';

const BASE = '/admin/platform/client-config-drift';

export type ClientConfigDriftCategory = 'REDIRECT_URI' | 'PASSKEY_RP' | 'DEPLOYMENT_ISSUER';

export type ClientConfigDriftVerdict = 'OK' | 'DRIFT' | 'BLOCKED';

export interface ClientConfigDriftItem {
  category: ClientConfigDriftCategory;
  tenantId?: string;
  appId?: string;
  field: string;
  currentValue?: string;
  verdict: ClientConfigDriftVerdict;
  targetValue?: string;
  suggestedAction?: string;
  autoFixable: boolean;
  reason?: string;
}

export interface ClientConfigDriftScanResult {
  items: ClientConfigDriftItem[];
  okCount: number;
  driftCount: number;
  blockedCount: number;
}

export interface ClientConfigDriftChange {
  category: ClientConfigDriftCategory;
  tenantId?: string;
  appId?: string;
  field: string;
  oldValue?: string;
  newValue?: string;
}

export interface ClientConfigDriftPlan {
  fingerprint: string;
  changes: ClientConfigDriftChange[];
  blocked: ClientConfigDriftItem[];
}

export interface ClientConfigDriftRowResult {
  category: ClientConfigDriftCategory;
  tenantId?: string;
  appId?: string;
  field: string;
  newValue?: string;
  success: boolean;
  message?: string;
}

export interface ClientConfigDriftApplyResult {
  fingerprint: string;
  appliedCount: number;
  failedCount: number;
  rows: ClientConfigDriftRowResult[];
}

export function scanClientConfigDrift() {
  return httpClient.post<ClientConfigDriftScanResult>({ url: `${BASE}/scan`, data: {} });
}

export function planClientConfigDrift(categories: ClientConfigDriftCategory[]) {
  return httpClient.post<ClientConfigDriftPlan>({ url: `${BASE}/plan`, data: { categories } });
}

export function applyClientConfigDrift(fingerprint: string, categories: ClientConfigDriftCategory[]) {
  return httpClient.post<ClientConfigDriftApplyResult>({
    url: `${BASE}/apply`,
    data: { fingerprint, categories },
  });
}
