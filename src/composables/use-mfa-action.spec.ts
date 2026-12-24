import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSensitiveOperationChallenge,
  verifySensitiveOperationChallenge,
  verifySensitiveOperationKnowledge,
} from '@/api/sensitive-operation';
import { useMfaAction, type RunWithMfaOptions } from './useMfaAction';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

// ui-components 仅提供 httpClient；mock 后真实 api 模块（常量与契约）仍可被 importOriginal 加载。
vi.mock('@sparkzxl/ui-components', () => ({ httpClient: { post } }));

vi.mock('antdv-next', () => ({
  message: { error: vi.fn(), success: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

vi.mock('@/locale/i18n', () => ({
  i18n: { global: { t: (key: string) => key } },
}));

vi.mock('@/api/sensitive-operation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/sensitive-operation')>();
  return {
    ...actual,
    createSensitiveOperationChallenge: vi.fn(),
    verifySensitiveOperationChallenge: vi.fn(),
    verifySensitiveOperationKnowledge: vi.fn(),
  };
});

const mockedCreate = vi.mocked(createSensitiveOperationChallenge);
const mockedVerify = vi.mocked(verifySensitiveOperationChallenge);
const mockedKnowledge = vi.mocked(verifySensitiveOperationKnowledge);

function envelopeError(errorCode: string) {
  // 兼容 errorEnvelope 读取的标准化 HttpClientError 形态（data = 业务信封）。
  return { data: { errorCode, message: errorCode } };
}

describe('useMfaAction 总开关 DISABLED 短路（0013 §4）', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('挑战创建返回 DISABLED 时静默执行原动作，弹窗全程不出现', async () => {
    mockedCreate.mockRejectedValueOnce(envelopeError('SENSITIVE_OPERATION_DISABLED'));
    const action = vi.fn().mockResolvedValue({ id: 42 });
    const { flow, runWithMfa } = useMfaAction();

    const result = await runWithMfa({
      scene: 'APPLICATION_DELETE',
      operationReference: '42',
      action,
    });

    expect(result).toEqual({ id: 42 });
    expect(action).toHaveBeenCalledTimes(1);
    expect(flow.visible).toBe(false);
    expect(flow.challenge).toBeUndefined();
  });

  it('挑战创建返回其他错误码时维持显式 fail-closed，绝不执行动作', async () => {
    mockedCreate.mockRejectedValueOnce(envelopeError('SENSITIVE_OPERATION_ACR_UNAVAILABLE'));
    const action = vi.fn().mockResolvedValue({ id: 42 });
    const { flow, runWithMfa } = useMfaAction();

    const result = await runWithMfa({
      scene: 'APPLICATION_DELETE',
      operationReference: '42',
      action,
    });

    expect(result).toBeUndefined();
    expect(action).not.toHaveBeenCalled();
    expect(flow.visible).toBe(false);
  });
});

describe('useMfaAction 知识步（0013 §7）', () => {
  const challenge = {
    challengeId: 'challenge-1',
    methods: ['TOTP', 'WEBAUTHN'],
    defaultMethod: 'TOTP',
    summary: '删除应用「demo」',
    knowledgeRequired: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('挑战返回 knowledgeRequired=true 时弹窗直接进入密码阶段', async () => {
    mockedCreate.mockResolvedValueOnce(challenge);
    const action = vi.fn().mockResolvedValue('ok');
    const { flow, runWithMfa, handleVerify } = useMfaAction();

    // runWithMfa 的 Promise 在流程终结（执行/取消）时才 resolve，此处只触发不 await。
    runWithMfa({ scene: 'APPLICATION_DELETE', operationReference: '42', action });
    await vi.waitFor(() => expect(flow.phase).toBe('knowledge'));
    expect(flow.visible).toBe(true);

    // 密码通过 → 回到输码阶段（不执行动作）
    mockedKnowledge.mockResolvedValueOnce({ knowledgeVerified: true });
    await handleVerify('correct-horse');
    expect(mockedKnowledge).toHaveBeenCalledWith('challenge-1', { password: 'correct-horse' });
    expect(flow.phase).toBe('challenging');
    expect(flow.errorText).toBe('');
    expect(action).not.toHaveBeenCalled();
  });

  it('验证阶段收到 KNOWLEDGE_REQUIRED 时切换密码阶段且不焚挑战', async () => {
    mockedCreate.mockResolvedValueOnce({ ...challenge, knowledgeRequired: false });
    const action = vi.fn().mockResolvedValue('ok');
    const { flow, runWithMfa, handleVerify } = useMfaAction();

    runWithMfa({ scene: 'APPLICATION_DELETE', operationReference: '42', action });
    // 初始 phase 即 'challenging'，必须等挑战真正落位而非等阶段值。
    await vi.waitFor(() => expect(flow.challenge?.challengeId).toBe('challenge-1'));
    expect(flow.phase).toBe('challenging');

    // 方法切换后判定变化：verify 返回 403 KNOWLEDGE_REQUIRED（不焚挑战）。
    mockedVerify.mockRejectedValueOnce(envelopeError('SENSITIVE_OPERATION_KNOWLEDGE_REQUIRED'));
    await handleVerify('123456');
    expect(flow.phase).toBe('knowledge');
    // 挑战未焚：挑战对象仍在，可继续密码步
    expect(flow.challenge?.challengeId).toBe('challenge-1');

    mockedKnowledge.mockResolvedValueOnce({ knowledgeVerified: true });
    await handleVerify('correct-horse');
    expect(flow.phase).toBe('challenging');
  });

  it('知识步错密展示剩余次数且停留密码阶段', async () => {
    mockedCreate.mockResolvedValueOnce(challenge);
    const action = vi.fn().mockResolvedValue('ok');
    const { flow, runWithMfa, handleVerify } = useMfaAction();

    runWithMfa({ scene: 'APPLICATION_DELETE', operationReference: '42', action });
    await vi.waitFor(() => expect(flow.phase).toBe('knowledge'));

    mockedKnowledge.mockRejectedValueOnce({
      data: {
        errorCode: 'SENSITIVE_OPERATION_KNOWLEDGE_INVALID',
        message: 'password is invalid',
        result: { remainingAttempts: 3 },
      },
    });
    await handleVerify('wrong-pass');
    expect(flow.phase).toBe('knowledge');
    // mock i18n 原样回 key：断言插值键被选中即可，剩余次数单独断言。
    expect(flow.errorText).toBe('mfa.passwordInvalidWithAttempts');
    expect(flow.remainingAttempts).toBe(3);
    expect(action).not.toHaveBeenCalled();
  });
});

describe('useMfaAction 业务失败停留态（0009 T3.1-A，2026-12-13 产品裁决 A）', () => {
  const challenge = {
    challengeId: 'challenge-failed',
    methods: ['TOTP'],
    defaultMethod: 'TOTP',
    summary: '删除应用「demo」',
    knowledgeRequired: false,
  };
  const bizError = { data: { errorCode: 'BIZ_DENIED', message: '余额不足' } };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  /** 开启流程并走完验证：验证通过后 executeAction 执行 action，失败则进入 failed 停留态。 */
  async function runToFailed(
    flow: { phase: string; visible: boolean; businessErrorText: string; challenge?: { challengeId: string } },
    runWithMfa: (o: RunWithMfaOptions) => Promise<unknown>,
    handleVerify: (code: string) => Promise<void>,
    action: () => Promise<unknown>,
  ) {
    const pending = runWithMfa({ scene: 'APPLICATION_DELETE', operationReference: '42', action });
    await vi.waitFor(() => expect(flow.challenge?.challengeId).toBe('challenge-failed'));
    mockedVerify.mockResolvedValueOnce({ verified: true, achievedAcr: 'mfa-strong' });
    await handleVerify('123456');
    await expect(pending).resolves.toBeUndefined();
  }

  it('业务失败时弹窗停留 failed 态且调用方 promise 立即以失败语义释放', async () => {
    mockedCreate.mockResolvedValueOnce(challenge);
    const action = vi.fn().mockRejectedValue(bizError);
    const { flow, runWithMfa, handleVerify } = useMfaAction();

    await runToFailed(flow as never, runWithMfa, handleVerify, action);

    expect(flow.phase).toBe('failed');
    expect(flow.visible).toBe(true);
    expect(flow.businessErrorText).toBe('余额不足');
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('failed 态重新发起复用原操作上下文，重试成功后经 finishFlow 关闭弹窗', async () => {
    mockedCreate.mockResolvedValueOnce(challenge);
    const action = vi.fn().mockRejectedValueOnce(bizError).mockResolvedValueOnce('ok');
    const { flow, runWithMfa, handleVerify, handleFailedRetry } = useMfaAction();

    await runToFailed(flow as never, runWithMfa, handleVerify, action);

    // 重新发起：挑战重建回到输码态，验证通过后动作重试成功并关闭弹窗
    mockedCreate.mockResolvedValueOnce({ ...challenge, challengeId: 'challenge-retry' });
    await handleFailedRetry();
    expect(flow.phase).toBe('challenging');
    expect(flow.challenge?.challengeId).toBe('challenge-retry');
    expect(flow.visible).toBe(true);

    mockedVerify.mockResolvedValueOnce({ verified: true, achievedAcr: 'mfa-strong' });
    await handleVerify('123456');
    expect(flow.visible).toBe(false);
    expect(flow.phase).not.toBe('failed');
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('failed 停留期间再次 runWithMfa 直接返回 undefined（防重入兜底）', async () => {
    mockedCreate.mockResolvedValueOnce(challenge);
    const action = vi.fn().mockRejectedValue(bizError);
    const { flow, runWithMfa, handleVerify } = useMfaAction();

    await runToFailed(flow as never, runWithMfa, handleVerify, action);

    const second = await runWithMfa({
      scene: 'APPLICATION_DELETE',
      operationReference: '42',
      action: vi.fn().mockResolvedValue('ok'),
    });
    expect(second).toBeUndefined();
    expect(flow.phase).toBe('failed');
  });

  it('failed 态取消关闭弹窗且清理失败文案', async () => {
    mockedCreate.mockResolvedValueOnce(challenge);
    const action = vi.fn().mockRejectedValue(bizError);
    const { flow, runWithMfa, handleVerify, handleCancel } = useMfaAction();

    await runToFailed(flow as never, runWithMfa, handleVerify, action);
    expect(flow.visible).toBe(true);

    handleCancel();
    expect(flow.visible).toBe(false);
    expect(flow.businessErrorText).toBe('');
  });
});
