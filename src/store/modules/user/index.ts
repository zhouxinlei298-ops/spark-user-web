import { defineStore } from 'pinia';
import { getPersonalInfo } from '@/api/user';
import { getContextTenant } from '@/api/tenant';
import { userInfoManager } from '@sparkzxl/ui-components';
import { clearBffSession } from '@/utils/bff-session';

import useTabBarStore from '../tab-bar';
import { UserInfo, UserState } from './types';

const useUserStore = defineStore('user', {
  state: (): UserState => ({
    id: undefined,
    username: undefined,
    nickname: undefined,
    name: undefined,
    userType: undefined,
    userTypeName: undefined,
    userCode: undefined,
    gender: undefined,
    phoneNumber: undefined,
    avatar: undefined,
    stationList: undefined,
    organization: undefined,
    email: undefined,
    birthdate: undefined,
    address: undefined,
    tenantId: undefined,
    tenantName: undefined,
    personalTenantId: undefined,
    canSwitchTenant: false,
    roles: ['admin'],
    createdAt: undefined,
    sessionReady: false,
  }),

  getters: {
    userInfo(state: UserState): UserInfo {
      const userInfo: Partial<UserState> = { ...state };
      delete userInfo.sessionReady;
      return userInfo as UserInfo;
    },
  },

  actions: {
    // Set user's information
    setInfo(partial: Partial<UserInfo>) {
      this.$patch(partial);
    },

    // Reset user's information
    resetInfo() {
      this.$reset();
    },

    // Get user's information
    async info() {
      const personalInfo = await getPersonalInfo();
      let contextTenant: { tenantId?: string; name?: string } | undefined;
      try {
        contextTenant = await getContextTenant();
      } catch {
        // When no tenant context is selected, use the identity tenant below.
      }
      const data = {
        id: personalInfo.id !== undefined ? String(personalInfo.id) : undefined,
        username: personalInfo.username,
        userCode: personalInfo.userCode,
        nickname: personalInfo.nickname,
        name: personalInfo.name,
        gender: personalInfo.gender,
        // 邮箱与手机号在会话中以脱敏值下发（回传相同掩码时后端保留原密文）
        phoneNumber: personalInfo.phoneNumber,
        phoneNumberVerified: personalInfo.phoneNumberVerified,
        email: personalInfo.email,
        emailVerified: personalInfo.emailVerified,
        birthdate: personalInfo.birthdate,
        avatar: personalInfo.avatar,
        address: personalInfo.address,
        createdAt: personalInfo.createdAt,
        // The working tenant is loaded independently from the personal identity.
        tenantId: contextTenant?.tenantId || personalInfo.tenantId,
        tenantName: contextTenant?.name,
        personalTenantId: personalInfo.tenantId,
        userType: personalInfo.userType,
        userTypeName: personalInfo.userTypeName,
        canSwitchTenant: personalInfo.canSwitchTenant,
        roles: [] as string[],
      };
      data.roles = ['admin'];
      this.setInfo(data);
      this.sessionReady = true;
      userInfoManager.setUserInfo(data);
    },

    // Logout
    async logout() {
      this.resetInfo();
      clearBffSession();
      userInfoManager.clearUserInfo();
      // 账号切换后不残留上一个会话的标签页
      useTabBarStore().removeAll();
    },
  },
});

export default useUserStore;
