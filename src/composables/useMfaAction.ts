import { message as Message } from 'antdv-next';
import { reactive } from 'vue';
import {
  SENSITIVE_OPERATION_ERROR_CODES,
  SENSITIVE_OPERATION_SCENES,
  createSensitiveOperationChallenge,
  verifySensitiveOperationChallenge,
  verifySensitiveOperationKnowledge,
  type SensitiveOperationScene,
} from '@/api/sensitive-operation';
import { i18n } from '@/locale/i18n';
import type { SensitiveOperationChallenge, SensitiveOperationWebauthnOptions } from '@/types/api';

/** 弹窗状态机阶段（051 交互状态机图：验证成功自动衔接执行，取消零副作用）。
 * 0013 §7 增 'knowledge'：挑战内密码再验证阶段（先行于输码/仪式）。 */
export type MfaFlowPhase = 'knowledge' | 'challenging' | 'binding' | 'executing' | 'conflict' | 'failed' | 'expired';

export interface MfaFlowState {
  /** 当前阶段。 */
  phase: MfaFlowPhase;
  /** 弹窗可见性。 */
  visible: boolean;
  /** 请求在途（创建/验证/绑定确认/重发）。 */
  loading: boolean;
  /** 当前挑战。 */
  challenge?: SensitiveOperationChallenge;
  /** 当前选中的验证方法。 */
  method?: string;
  /** 输码态错误文案（码错 / 剩余次数）。 */
  errorText: string;
  /** 验证码错误剩余尝试次数。 */
  remainingAttempts?: number;
  /** 业务失败透出文案。 */
  businessErrorText: string;
  /** 内嵌绑定方式：TOTP 扫码绑定，或 Passkey 注册（Tier-1 只能由 Passkey 满足）。 */
  bindMethod?: 'TOTP' | 'WEBAUTHN';
}

export interface RunWithMfaOptions<T = unknown> {
  /** 敏感操作场景（SENSITIVE_OPERATION_SCENES 键）。 */
  scene: SensitiveOperationScene;
  /** 操作引用（服务端业务标识，如工单号）。 */
  operationReference: string;
  /** 参与操作哈希的请求参数（与执行请求体一致）。 */
  params?: Record<string, string>;
  /** 验证通过后静默执行的原动作。 */
  action: () => Promise<T>;
  /** 证据已消费 / 已失效（双开、重放）后的回调，如刷新列表。 */
  onConflict?: () => void;
}

interface ErrorEnvelope {
  errorCode?: string;
  message?: string;
  errorMessage?: string;
  remainingAttempts?: number;
  bindableMethods?: string[];
}

interface ErrorResult {
  remainingAttempts?: number;
  bindableMethods?: string[];
}

function errorEnvelope(error: unknown): ErrorEnvelope {
  // 兼容两种形态：标准化 HttpClientError（data = 业务信封）与原始 AxiosError（response.data = 信封）。
  const candidate = error as {
    data?: { errorCode?: string; message?: string; errorMessage?: string; result?: ErrorResult };
    response?: { data?: { errorCode?: string; message?: string; errorMessage?: string; result?: ErrorResult } };
    errorCode?: string;
    message?: string;
    errorMessage?: string;
    result?: ErrorResult;
  };
  // http-client 未开启 throwStandardError 时抛出的是裸信封对象本身，此时 candidate 即信封。
  const envelope = candidate?.data ?? candidate?.response?.data ?? candidate;
  return {
    errorCode: envelope?.errorCode,
    // errorMessage 承载具体失败原因（如 PUBLICATION_SNAPSHOT_MISMATCH 的修复提示），
    // message 为泛化文案；两者都缺失时回落到异常顶层 message。
    message: envelope?.errorMessage || envelope?.message || candidate?.message,
    remainingAttempts: envelope?.result?.remainingAttempts,
    bindableMethods: envelope?.result?.bindableMethods,
  };
}

/**
 * 选择内嵌绑定方式：可绑定方法含 TOTP 时优先 TOTP（扫码即可，成本最低）；
 * 仅能由 Passkey 满足（Tier-1 mfa-strong）时引导注册 Passkey。服务端未下发时按 TOTP 兜底。
 */
function pickBindMethod(bindableMethods?: string[]): 'TOTP' | 'WEBAUTHN' {
  if (!bindableMethods || bindableMethods.length === 0 || bindableMethods.includes('TOTP')) {
    return 'TOTP';
  }
  return bindableMethods.includes('WEBAUTHN') ? 'WEBAUTHN' : 'TOTP';
}

/** 从挑战/验证响应解析过期时间戳（毫秒），容忍 ISO 字符串与秒/毫秒数值形态。 */
export function parseExpiryMillis(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 1e12 ? value : value * 1000;
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
      return numeric > 1e12 ? numeric : numeric * 1000;
    }
  }
  return Date.now() + 5 * 60 * 1000;
}

const { t } = i18n.global;

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function bytesToBase64Url(bytes: ArrayBuffer): string {
  const binary = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** 浏览器 Passkey 断言仪式：navigator.credentials.get → base64url 断言 JSON。 */
async function buildWebAuthnAssertion(webauthn: SensitiveOperationWebauthnOptions): Promise<string> {
  // 服务端下发的断言材料形如 { publicKey: {...} }（与注册侧 browserPublicKeyCreationOptions 同构），
  // 必须先解包；否则 challenge/allowCredentials 读空，断言必被服务端拒绝。
  const source = webauthn.options as Record<string, unknown>;
  const publicKey = (source.publicKey && typeof source.publicKey === 'object' ? source.publicKey : source) as {
    challenge?: string;
    allowCredentials?: Array<{ id?: string; type?: string }>;
    userVerification?: UserVerificationRequirement;
    timeout?: number;
    rpId?: string;
  };
  if (!publicKey.challenge) {
    throw new Error('invalid webauthn options');
  }
  const credential = await navigator.credentials.get({
    publicKey: {
      challenge: base64UrlToBytes(String(publicKey.challenge ?? '')),
      rpId: publicKey.rpId,
      timeout: publicKey.timeout,
      userVerification: publicKey.userVerification,
      allowCredentials: (publicKey.allowCredentials ?? []).map((item) => ({
        type: 'public-key' as const,
        id: base64UrlToBytes(String(item.id ?? '')),
      })),
    },
  });
  if (!credential || credential.type !== 'public-key') {
    throw new Error('webauthn ceremony aborted');
  }
  const assertion = credential as PublicKeyCredential;
  const response = assertion.response as AuthenticatorAssertionResponse;
  return JSON.stringify({
    challengeId: webauthn.challengeId,
    id: assertion.id,
    rawId: bytesToBase64Url(assertion.rawId),
    clientDataJSON: bytesToBase64Url(response.clientDataJSON),
    authenticatorData: bytesToBase64Url(response.authenticatorData),
    signature: bytesToBase64Url(response.signature),
    userHandle: response.userHandle ? bytesToBase64Url(response.userHandle) : null,
  });
}

export function useMfaAction() {
  const flow = reactive<MfaFlowState>({
    phase: 'challenging',
    visible: false,
    loading: false,
    errorText: '',
    businessErrorText: '',
  });

  let pendingOptions: RunWithMfaOptions | null = null;
  let resolveFlow: ((value: unknown) => void) | null = null;

  /** 仅释放调用方 promise：不关弹窗、不清 pendingOptions（失败态停留与重新发起依赖原操作上下文）。 */
  const releaseFlow = (value: unknown) => {
    const resolve = resolveFlow;
    resolveFlow = null;
    resolve?.(value);
  };

  const finishFlow = (value: unknown) => {
    pendingOptions = null;
    flow.visible = false;
    flow.loading = false;
    flow.challenge = undefined;
    flow.errorText = '';
    flow.remainingAttempts = undefined;
    flow.businessErrorText = '';
    releaseFlow(value);
  };

  const createChallenge = async (preferredMethod?: string) => {
    const options = pendingOptions!;
    return createSensitiveOperationChallenge({
      operationType: SENSITIVE_OPERATION_SCENES[options.scene],
      operationReference: options.operationReference,
      params: options.params,
      preferredMethod: preferredMethod || undefined,
    });
  };

  const executeAction = async () => {
    const options = pendingOptions!;
    flow.phase = 'executing';
    flow.loading = true;
    try {
      const result = await options.action();
      finishFlow(result);
    } catch (error) {
      const { errorCode, message } = errorEnvelope(error);
      if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.REQUIRED) {
        // 已消费 ≠ 无权限：专用文案 + 刷新（§4.9 T4）。
        flow.phase = 'conflict';
        options.onConflict?.();
      } else {
        // 业务失败（0009 T3.1-A，2026-12-13 产品裁决 A）：弹窗停留展示 failed 态与
        // 「重新发起需再次验证」提示，不再立即关闭；同时立即以失败语义释放调用方
        // promise，避免 await 永久挂起（按钮永久 loading）。错误文案由弹窗 SpAResult
        // 完整承载，不再叠加一闪即逝的 toast。pendingOptions 保留供「重新发起」复用。
        flow.phase = 'failed';
        flow.businessErrorText = message || t('mfa.businessFailed');
        releaseFlow(undefined);
      }
      flow.loading = false;
    }
  };

  const openChallenge = async (preferredMethod?: string) => {
    flow.loading = true;
    flow.errorText = '';
    flow.remainingAttempts = undefined;
    flow.businessErrorText = '';
    try {
      const created = await createChallenge(preferredMethod);
      flow.challenge = created;
      flow.method = created.defaultMethod;
      // 0013 §7：默认方法口径 hint 为 true 时先进入密码阶段（切方法后以 verify 判定为准）。
      flow.phase = created.knowledgeRequired ? 'knowledge' : 'challenging';
      flow.visible = true;
    } catch (error) {
      const { errorCode, message, bindableMethods } = errorEnvelope(error);
      if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.FACTOR_REQUIRED) {
        // 无可用因子：拦截时内嵌快速绑定（不跳页，不丢 pending 表单，见 §5.5）；
        // 按服务端下发的可绑定方法选择 TOTP 或 Passkey（Tier-1 只能由 Passkey 满足）。
        flow.bindMethod = pickBindMethod(bindableMethods);
        flow.phase = 'binding';
        flow.visible = true;
        return;
      }
      if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.DISABLED) {
        // 总开关关闭（0013 §4）：全链路显式豁免——弹窗全程不出现，静默执行原动作；
        // 执行期若开关被重新打开收到 REQUIRED，由 executeAction 既有 conflict 分支承接。
        await executeAction();
        return;
      }
      // 显式 fail-closed：挑战创建失败绝不执行动作（§5 useMfaAction v2）。
      if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.ACR_UNAVAILABLE) {
        Message.error(t('mfa.acrUnavailable'));
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.RATE_LIMITED) {
        Message.error(t('mfa.rateLimited'));
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.SMS_UNAVAILABLE) {
        Message.error(t('mfa.smsUnavailable'));
      } else {
        Message.error(message || t('mfa.createFailed'));
      }
      finishFlow(undefined);
    } finally {
      flow.loading = false;
    }
  };

  const runWithMfa = <T>(options: RunWithMfaOptions<T>): Promise<T | undefined> => {
    // failed 态停留时 promise 已释放但弹窗仍在：flow.visible 兜底防重入，
    // 避免二次调用覆盖 pendingOptions 或重复开弹窗。
    if (resolveFlow || flow.visible) {
      return Promise.resolve(undefined);
    }
    pendingOptions = options as RunWithMfaOptions;
    return new Promise<T | undefined>((resolve) => {
      resolveFlow = resolve as (value: unknown) => void;
      openChallenge();
    });
  };

  const dispatchVerify = async (challengeId: string, param: { code: string; method?: string; webauthnAssertion?: string }) => {
    try {
      const result = await verifySensitiveOperationChallenge(challengeId, param);
      if (result.verified) {
        await executeAction();
        return;
      }
      flow.errorText = t('mfa.codeInvalid');
    } catch (error) {
      const { errorCode, message, remainingAttempts } = errorEnvelope(error);
      if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.CODE_INVALID) {
        flow.errorText =
          typeof remainingAttempts === 'number'
            ? t('mfa.codeInvalidWithAttempts', { remaining: remainingAttempts })
            : message || t('mfa.codeInvalid');
        flow.remainingAttempts = remainingAttempts;
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.CHALLENGE_EXPIRED) {
        flow.phase = 'expired';
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.KNOWLEDGE_REQUIRED) {
        // 0013 §7：方法切换后判定变化（不焚挑战）——切密码阶段补验后重入。
        flow.phase = 'knowledge';
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.ACR_UNAVAILABLE) {
        // 因子已验证但不满足本操作要求（挑战已焚）：如实告知并结束流程，不伪装成「已过期」。
        Message.error(t('mfa.acrUnavailable'));
        finishFlow(undefined);
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.SMS_UNAVAILABLE) {
        flow.errorText = t('mfa.smsUnavailable');
      } else {
        flow.errorText = message || t('mfa.verifyFailed');
      }
    }
  };

  /** WebAuthn 浏览器仪式：取断言 → 携 method=WEBAUTHN 走同一验证分发。 */
  const handleWebAuthnVerify = async () => {
    const { challenge } = flow;
    const webauthn = challenge?.webauthnOptions;
    if (!challenge?.challengeId || !webauthn) {
      flow.phase = 'expired';
      return;
    }
    flow.loading = true;
    flow.errorText = '';
    try {
      const assertionJson = await buildWebAuthnAssertion(webauthn);
      await dispatchVerify(challenge.challengeId, {
        code: '',
        method: 'WEBAUTHN',
        webauthnAssertion: assertionJson,
      });
    } catch (error) {
      // 用户取消 Passkey 仪式（NotAllowedError/AbortError）不算失败：静默复位等待重试。
      const errorName = (error as { name?: string })?.name;
      if (errorName !== 'NotAllowedError' && errorName !== 'AbortError') {
        flow.errorText = t('mfa.webauthnFailed');
      }
    } finally {
      flow.loading = false;
    }
  };

  /**
   * 知识步密码再验证（0013 §7）：成功 → 回到输码/仪式阶段（方法不变，WEBAUTHN 断言
   * 选项仍为创建时签发）；400 → 密码错误文案 + 共享预算剩余次数；410 → 失效重试页。
   */
  const dispatchKnowledgeVerify = async (challengeId: string, password: string) => {
    try {
      const result = await verifySensitiveOperationKnowledge(challengeId, { password });
      if (result.knowledgeVerified) {
        flow.phase = 'challenging';
        flow.errorText = '';
      }
    } catch (error) {
      const { errorCode, message, remainingAttempts } = errorEnvelope(error);
      if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.KNOWLEDGE_INVALID) {
        flow.errorText =
          typeof remainingAttempts === 'number'
            ? t('mfa.passwordInvalidWithAttempts', { remaining: remainingAttempts })
            : message || t('mfa.passwordInvalid');
        flow.remainingAttempts = remainingAttempts;
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.CHALLENGE_EXPIRED) {
        flow.phase = 'expired';
      } else if (errorCode === SENSITIVE_OPERATION_ERROR_CODES.RATE_LIMITED) {
        flow.errorText = t('mfa.rateLimited');
      } else {
        flow.errorText = message || t('mfa.verifyFailed');
      }
    }
  };

  const handleVerify = async (code: string) => {
    if (!flow.challenge?.challengeId || !pendingOptions) {
      flow.phase = 'expired';
      return;
    }
    flow.loading = true;
    flow.errorText = '';
    flow.remainingAttempts = undefined;
    try {
      if (flow.phase === 'knowledge') {
        // 知识阶段复用 verify 事件：入参是密码而非验证码（弹窗按 phase 校验）。
        await dispatchKnowledgeVerify(flow.challenge.challengeId, code);
      } else {
        await dispatchVerify(flow.challenge.challengeId, { code, method: flow.method });
      }
    } finally {
      flow.loading = false;
    }
  };

  const handleResend = async () => {
    if (!pendingOptions || flow.loading) {
      return;
    }
    await openChallenge(flow.method === 'SMS_OTP' ? 'SMS_OTP' : undefined);
  };

  const handleMethodChange = async (method: string) => {
    if (!pendingOptions || flow.loading || flow.method === method) {
      return;
    }
    flow.method = method;
    // 重发走 challenges 接口重入（§4.5）：所选方法透传服务端（TOTP/SMS_OTP/WEBAUTHN），
    // 服务端未持有所选因子时回退策略默认方法，60s 冷却服务端强制。
    await openChallenge(method);
  };

  const handleBound = async () => {
    // 绑定成功回到输码态：下一个动作就是验证本条（重新创建）挑战。
    await openChallenge();
  };

  const handleExpiredRetry = async () => {
    // EXPIRED 不自动重建：必须用户点击重新发起（防静默循环 + 对限流友好）。
    await openChallenge(flow.method);
  };

  const handleFailedRetry = async () => {
    // 业务失败态「重新发起」（0009 T3.1-A）：复用保留的 pendingOptions 重开挑战，
    // 重新发起需再次通过身份验证；promise 已在失败时释放，重试成功经 finishFlow 关闭弹窗。
    if (!pendingOptions || flow.loading) {
      return;
    }
    await openChallenge(flow.method);
  };

  const handleCancel = () => {
    // 任意状态关闭弹窗即取消：零副作用，服务端挑战自然过期。
    finishFlow(undefined);
  };

  return {
    flow,
    runWithMfa,
    handleVerify,
    handleWebAuthnVerify,
    handleCancel,
    handleResend,
    handleMethodChange,
    handleBound,
    handleExpiredRetry,
    handleFailedRetry,
  };
}
