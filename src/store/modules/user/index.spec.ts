import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { toPersonalInfo, type BffSessionPayload } from '@/utils/bff-session';
import useUserStore from './index';

const getPersonalInfo = vi.hoisted(() => vi.fn());
const getContextTenant = vi.hoisted(() => vi.fn());
const setUserInfo = vi.hoisted(() => vi.fn());

vi.mock('@/api/user', () => ({
  getPersonalInfo,
}));

vi.mock('@/api/tenant', () => ({
  getContextTenant,
}));

vi.mock('@/api/login', () => ({}));

vi.mock('@sparkzxl/ui-components', () => ({
  userInfoManager: {
    setUserInfo,
    clearUserInfo: vi.fn(),
  },
}));

const SESSION_PAYLOAD: BffSessionPayload = {
  tenant_id: 'master',
  sub: '1248084109452902400',
  birthdate: '2001-05-17',
  email_verified: false,
  gender: '男',
  amr: ['pwd', 'otp', 'totp'],
  phone_number_verified: false,
  preferred_username: 'admin',
  userTypeName: '管理用户',
  name: '管理员',
  nickname: '管理员',
  phone_number: '188****0664',
  userType: 'master',
  email: 'z***@163.com',
  csrf_token: 'n3SlCsTeMK0fDyPugdFJl0KS3bAtRwVESxFUl2rJucM',
  can_switch_tenant: true,
};

describe('user store session initialization', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    getPersonalInfo.mockReset();
    getContextTenant.mockReset();
    setUserInfo.mockReset();
    getContextTenant.mockRejectedValue(new Error('no tenant context'));
    getPersonalInfo.mockImplementation(async () => toPersonalInfo(SESSION_PAYLOAD));
  });

  it('fills the store from the BFF session claim names', async () => {
    const userStore = useUserStore();

    await userStore.info();

    expect(userStore.id).toBe('1248084109452902400');
    expect(userStore.username).toBe('admin');
    expect(userStore.name).toBe('管理员');
    expect(userStore.nickname).toBe('管理员');
    expect(userStore.gender).toBe('男');
    expect(userStore.birthdate).toBe('2001-05-17');
    expect(userStore.phoneNumber).toBe('188****0664');
    expect(userStore.email).toBe('z***@163.com');
    expect(userStore.userType).toBe('master');
    expect(userStore.userTypeName).toBe('管理用户');
    expect(userStore.canSwitchTenant).toBe(true);
    // 未选择租户上下文时，工作租户回退到身份租户
    expect(userStore.tenantId).toBe('master');
    expect(userStore.personalTenantId).toBe('master');
    expect(userStore.sessionReady).toBe(true);
    expect(setUserInfo).toHaveBeenCalledTimes(1);
  });

  it('keeps the switched working tenant separate from the identity tenant', async () => {
    getContextTenant.mockResolvedValue({ tenantId: 'tenant-2' });
    const userStore = useUserStore();

    await userStore.info();

    expect(userStore.tenantId).toBe('tenant-2');
    expect(userStore.personalTenantId).toBe('master');
  });
});
