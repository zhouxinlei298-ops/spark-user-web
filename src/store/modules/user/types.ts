import type { UploadFileModel } from '@sparkzxl/shared-types';

export interface UserInfo {
  id?: string;
  username?: string;
  nickname?: string;
  name?: string;
  userType?: string;
  userTypeName?: string;
  userCode?: string | number;
  gender?: string;
  phoneNumber?: string;
  phoneNumberVerified?: boolean;
  email?: string;
  emailVerified?: boolean;
  birthdate?: string;
  avatar?: string | UploadFileModel[];
  address?: string;
  tenantId?: string;
  tenantName?: string;
  personalTenantId?: string;
  canSwitchTenant?: boolean;
  stationList?: [];
  organization?: any;
  roles: string[];
  createdAt?: string;
}

export interface UserState extends UserInfo {
  sessionReady: boolean;
}
