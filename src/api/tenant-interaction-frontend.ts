import { httpClient } from '@sparkzxl/ui-components';

const BASE = '/admin/platform/tenant-interaction-frontends';

export type InteractionFrontendStatus = 'ACTIVE' | 'DRAIN';

export type TenantInteractionFrontendStatus = 'DRAFT' | 'PUBLISHED' | 'DISABLED';

export type InteractionPageType = 'login' | 'register' | 'forgot-password' | 'consent' | 'verification' | 'logout-confirm';

export interface InteractionFrontendPageVO {
  type: InteractionPageType;
  path: string;
}

export interface InteractionFrontendVO {
  appId: string;
  origin: string;
  basePath: string;
  contractVersion: string;
  pages: InteractionFrontendPageVO[];
  status: InteractionFrontendStatus;
  defaultFrontend: boolean;
}

export interface TenantInteractionFrontendVO {
  tenantId: string;
  tenantName?: string;
  frontendAppId?: string;
  status?: TenantInteractionFrontendStatus;
  publishedVersion?: number;
  version?: number;
  frontendAppIds: string[];
}

export interface TenantInteractionFrontendSaveCommand {
  tenantId: string;
  frontendAppId: string;
  status: TenantInteractionFrontendStatus;
  version?: number;
}

export function getInteractionFrontendRegistry() {
  return httpClient.get<InteractionFrontendVO[]>({ url: `${BASE}/registry` });
}

export function getTenantInteractionFrontendDetail(tenantId: string) {
  return httpClient.get<TenantInteractionFrontendVO>({ url: `${BASE}/detail`, params: { tenantId } });
}

export function saveTenantInteractionFrontend(data: TenantInteractionFrontendSaveCommand) {
  return httpClient.post<boolean>({ url: `${BASE}/save`, data });
}
