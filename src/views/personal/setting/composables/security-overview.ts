import { inject, provide, reactive, type InjectionKey } from 'vue';
import { listPasskeys, type PasskeyCredential } from '@/api/passkeys';
import { listVerificationCredentials, recoveryCodeStatus, verificationCapabilities } from '@/api/verification-credentials';

/**
 * 账号安全概览状态。
 *
 * <p>页面级共享：左侧内容区与右侧概览卡消费同一份数据，避免各自请求后状态互相矛盾。
 * 任一接口失败时保留已有结论，不把「请求失败」降级成「未绑定」。</p>
 */
export interface SecurityOverviewState {
  loading: boolean;
  loaded: boolean;
  /** 可管理凭据：ACTIVE 可立即认证，DISABLED 仍可重新启用或撤销。 */
  manageablePasskeys: PasskeyCredential[];
  /** 生效凭据：仅用于安全完成度与「已绑定」结论。 */
  passkeys: PasskeyCredential[];
  totpBound: boolean;
  smsBound: boolean;
  smsMaskedTarget: string;
  recoveryCodeCount: number;
  /**
   * 服务端下发的可用附加验证方式。
   *
   * <p>查不到时保留上一次结论（初始为全部方式），避免把"暂时查不到"降级成"不推荐"。</p>
   */
  applicableMethods: string[];
}

export interface SecurityOverviewContext {
  state: SecurityOverviewState;
  reload: () => Promise<void>;
}

/** 概览进度只统计「建议完成项」，密码属于基线登录方式，不参与计算。 */
export interface SecurityChecklistItem {
  key: 'passkey' | 'totp' | 'sms' | 'recovery';
  done: boolean;
}

/** 清单项与附加验证方式编码的对应关系。 */
const CHECKLIST_METHODS: Record<SecurityChecklistItem['key'], string> = {
  passkey: 'WEBAUTHN',
  totp: 'TOTP',
  sms: 'SMS_OTP',
  recovery: 'RECOVERY_CODE',
};

/** 能力接口不可用时的回退：按本地全部方式展示（不隐藏任何项）。 */
const ALL_CHECKLIST_METHODS = Object.values(CHECKLIST_METHODS);

export interface SecurityChecklistInput {
  passkeyCount: number;
  totpBound: boolean;
  smsBound: boolean;
  recoveryCodeCount: number;
  /** 服务端下发的可用方式；缺省表示不做过滤。 */
  applicableMethods?: string[];
}

export const SECURITY_OVERVIEW_KEY: InjectionKey<SecurityOverviewContext> = Symbol('security-overview');

export function createSecurityOverviewContext(): SecurityOverviewContext {
  const state = reactive<SecurityOverviewState>({
    loading: false,
    loaded: false,
    manageablePasskeys: [],
    passkeys: [],
    totpBound: false,
    smsBound: false,
    smsMaskedTarget: '',
    recoveryCodeCount: 0,
    applicableMethods: ALL_CHECKLIST_METHODS,
  });

  const reload = async () => {
    state.loading = true;
    const [passkeys, credentials, recovery, capabilities] = await Promise.allSettled([
      listPasskeys(),
      listVerificationCredentials(),
      recoveryCodeStatus(),
      verificationCapabilities(),
    ]);
    if (passkeys.status === 'fulfilled') {
      // DISABLED 仍需要展示给用户重新启用；REVOKED 是终态，不进入管理列表或生效统计。
      const manageable = (passkeys.value || []).filter((credential) => credential.status === 'ACTIVE' || credential.status === 'DISABLED');
      state.manageablePasskeys = manageable;
      state.passkeys = manageable.filter((credential) => credential.status === 'ACTIVE');
    }
    if (credentials.status === 'fulfilled') {
      const active = (credentials.value || []).filter((credential) => credential.status === 'ACTIVE');
      state.totpBound = active.some((credential) => credential.verificationMethod === 'TOTP');
      const sms = active.find((credential) => credential.verificationMethod === 'SMS_OTP');
      state.smsBound = Boolean(sms);
      state.smsMaskedTarget = sms?.targetMasked || '';
    }
    if (recovery.status === 'fulfilled') {
      state.recoveryCodeCount = Number(recovery.value?.activeCount || 0);
    }
    if (capabilities.status === 'fulfilled' && Array.isArray(capabilities.value?.methods)) {
      state.applicableMethods = capabilities.value.methods;
    }
    state.loaded = true;
    state.loading = false;
  };

  return { state, reload };
}

export function provideSecurityOverview(context: SecurityOverviewContext) {
  provide(SECURITY_OVERVIEW_KEY, context);
}

export function useSecurityOverview(): SecurityOverviewContext {
  const context = inject(SECURITY_OVERVIEW_KEY);
  if (!context) {
    throw new Error('security overview context is required');
  }
  return context;
}

export function securityChecklist(input: SecurityChecklistInput): SecurityChecklistItem[] {
  const applicable = input.applicableMethods || ALL_CHECKLIST_METHODS;
  return (
    [
      { key: 'passkey', done: input.passkeyCount > 0 },
      { key: 'totp', done: input.totpBound },
      { key: 'sms', done: input.smsBound },
      { key: 'recovery', done: input.recoveryCodeCount > 0 },
    ] as SecurityChecklistItem[]
  ).filter((item) => applicable.includes(CHECKLIST_METHODS[item.key]));
}

export function securityCompletionPercent(items: SecurityChecklistItem[]): number {
  if (items.length === 0) return 0;
  return Math.round((items.filter((item) => item.done).length / items.length) * 100);
}
