import type { TenantBootstrapApplication } from '@/api/tenant';

export type OssMode = 'DISABLED' | 'PLATFORM' | 'SELECTED';

export interface TenantBootstrapForm {
  tenantId: string;
  name: string;
  contact: string;
  phoneNumber: string;
  expirationDateTime?: string;
  status: boolean;
  adminUsername: string;
  adminPassword: string;
  applications: TenantBootstrapApplication[];
  ossMode: OssMode;
  platformBinding: string;
  selectedBindings: string[];
}
