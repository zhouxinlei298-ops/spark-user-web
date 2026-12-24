export interface RBAC0 {
  organizationType: string;
  organizationId: string;
  socialCreditCode: string;
  roleIdList: string[];
  stationIdList: string[];
}

export interface RBAC1 {
  organizationIdList: string[];
  roleIdList: string[];
}

export interface OrganizationRoleStation {
  organizationType: string;
  organizationId: string;
  roleIdList: string[];
  stationIdList: string[];
  organizationTypeLabel: string;
  organizationLabel: string;
  roleLabels: string[];
  stationLabels: string[];
}

export interface RBAC2 {
  dataList: OrganizationRoleStation[];
}

export interface RBAC {
  rbac0: RBAC0;
  rbac1: RBAC1;
  rbac2: RBAC2;
}

export const RBAC_MODELS = {
  RBAC0: 'RBAC0',
  RBAC1: 'RBAC1',
  RBAC2: 'RBAC2',
} as const;

export type RbacModel = (typeof RBAC_MODELS)[keyof typeof RBAC_MODELS];

export const ORGANIZATION_TYPE = { ENTERPRISE: 'enterprise' } as const;

/** 仅支持 RBAC0 基本模型的用户类型 */
export const RBAC0_ONLY_USER_TYPES = new Set(['master', 'enterprise', 'third_party']);

export const createRbacData = (userType = ''): RBAC => ({
  rbac0: {
    organizationType: userType === ORGANIZATION_TYPE.ENTERPRISE ? ORGANIZATION_TYPE.ENTERPRISE : '',
    organizationId: '',
    socialCreditCode: '',
    roleIdList: [],
    stationIdList: [],
  } as RBAC0,
  rbac1: { organizationIdList: [], roleIdList: [] } as RBAC1,
  rbac2: { dataList: [] } as RBAC2,
});
