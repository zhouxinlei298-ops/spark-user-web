import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicAccountFlow } from './public-account-flow';

const fetchMock = vi.fn();
const reply = (data: Record<string, unknown>, status = 200) => new Response(JSON.stringify(data), { status });
const grant = (nextAction = 'SEND_CODE') => ({
  actionTicket: 'public-test-proof',
  ticketExpiresAt: Date.now() + 120_000,
  nextAction,
});
const start = (nextAction = 'SEND_CODE') => reply({ flowId: 'flow-test', csrfToken: 'public-test-csrf', ...grant(nextAction) });
beforeEach(() => {
  vi.stubEnv('VITE_APP_BASE_API', '/api');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('匿名账号页面凭证', () => {
  it('仅同源携带专属证明，完成后清理，不携带管理 BFF 头', async () => {
    fetchMock.mockResolvedValueOnce(start()).mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    await flow.sendCode('public@example.test');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tenant-test/registration/start');
    const options = fetchMock.mock.calls[1][1];
    expect(options.credentials).toBe('same-origin');
    expect(options.redirect).toBe('error');
    expect(options.cache).toBe('no-store');
    expect(Object.keys(options.headers).sort()).toEqual(['Accept', 'Content-Type', 'X-Public-Account-CSRF', 'X-Public-Account-Ticket']);
    fetchMock.mockResolvedValueOnce(reply({ nextAction: 'LOGIN', status: 'ACTIVE' }, 201));
    await flow.complete({ identifier: 'public@example.test', password: 'public-test-password' });
    await expect(flow.complete({ identifier: 'public@example.test' })).rejects.toThrow('流程已失效');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('密码注册直接启动 COMPLETE 流程，不请求验证码', async () => {
    fetchMock.mockResolvedValueOnce(start('COMPLETE')).mockResolvedValueOnce(reply({ status: 'ACTIVE', nextAction: 'LOGIN' }, 201));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    const result = await flow.complete({ identifier: 'public-user', password: 'public-test-password' }, { startMethod: 'password' });
    expect(result).toEqual({ status: 'ACTIVE', nextAction: 'LOGIN' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tenant-test/registration/start');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ method: 'password' });
    expect(fetchMock.mock.calls[1][0]).toBe('/api/tenant-test/registration/complete');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      identifier: 'public-user',
      password: 'public-test-password',
      registrationId: 'flow-test',
    });
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/verification-code'))).toBe(false);
  });

  it('未启动的邮箱注册不能直接提交密码', async () => {
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    await expect(flow.complete({ identifier: 'public@example.test', password: 'public-test-password' })).rejects.toThrow('流程已失效');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['ACTIVE', 'LOGIN'],
    ['PENDING_APPROVAL', 'WAIT_FOR_APPROVAL'],
  ])('提交响应丢失后只读恢复 %s，不再提交密码', async (status, nextAction) => {
    fetchMock.mockResolvedValueOnce(start()).mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    await flow.sendCode('public@example.test');
    fetchMock.mockRejectedValueOnce(new Error('simulated lost response'));
    await expect(flow.complete({ identifier: 'public@example.test', password: 'public-test-password' })).rejects.toThrow(
      '公开账号请求未完成',
    );
    fetchMock.mockResolvedValueOnce(reply({ status, nextAction }));
    const result = await flow.complete({ identifier: 'public@example.test', password: 'public-test-password' });
    expect(result).toEqual({ status, nextAction });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[3][0]).toBe('/api/tenant-test/registration/recover');
    expect(JSON.parse(fetchMock.mock.calls[3][1].body)).toEqual({ flowId: 'flow-test', action: 'COMPLETE' });
    await expect(flow.complete({ identifier: 'public@example.test' })).rejects.toThrow('流程已失效');
  });

  it.each([false, true])('重置提交或响应丢失恢复后只查询撤销状态，丢失=%s', async (lost) => {
    fetchMock.mockResolvedValueOnce(start()).mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'password-reset');
    await flow.sendCode('public@example.test');
    const pending = { status: 'PASSWORD_RESET_PENDING', nextAction: 'WAIT_FOR_REVOCATION' };
    const fields = { identifier: 'public@example.test', password: 'public-test-password', verificationCode: '123456' };
    if (lost) {
      fetchMock.mockRejectedValueOnce(new Error('simulated lost response'));
      await expect(flow.complete(fields)).rejects.toThrow('公开账号请求未完成');
    }
    fetchMock.mockResolvedValueOnce(reply(pending));
    expect(await flow.complete(fields)).toEqual(pending);
    fetchMock.mockResolvedValueOnce(reply(pending));
    expect(await flow.recover()).toEqual(pending);
    const completed = { status: 'PASSWORD_RESET_COMPLETED', nextAction: 'LOGIN' };
    fetchMock.mockResolvedValueOnce(reply(completed));
    expect(await flow.recover()).toEqual(completed);
    const query = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    expect(query?.[0]).toBe('/api/tenant-test/registration/password-reset/recover');
    expect(JSON.parse(query?.[1].body)).toEqual({ flowId: 'flow-test', action: 'COMPLETE' });
    expect(query?.[1].headers).not.toHaveProperty('X-Public-Account-Ticket');
    await expect(flow.sendCode('public@example.test')).rejects.toThrow('密码修改已提交');
    fetchMock.mockResolvedValueOnce(reply(completed));
    expect(await flow.complete(fields)).toEqual(completed);
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/complete'))).toHaveLength(1);
    // 结果异常也不能把已提交流程降级为可写动作。
    fetchMock.mockResolvedValueOnce(reply(grant('COMPLETE')));
    await expect(flow.complete(fields)).rejects.toThrow('无法确认');
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/complete'))).toHaveLength(1);
  });

  it('重发先恢复许可，恢复不发送旧动作票据', async () => {
    fetchMock
      .mockResolvedValueOnce(start())
      .mockResolvedValueOnce(reply(grant('COMPLETE')))
      .mockResolvedValueOnce(reply(grant('SEND_CODE')))
      .mockResolvedValueOnce(start())
      .mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'password-reset');
    await flow.sendCode('public@example.test');
    await flow.sendCode('public@example.test');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/tenant-test/registration/password-reset/recover');
    expect(fetchMock.mock.calls[2][1].headers).not.toHaveProperty('X-Public-Account-Ticket');
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ flowId: 'flow-test', action: 'SEND_CODE' });
    // 挑战一次性消费：恢复后必须换发新挑战，再以新流程发码。
    expect(fetchMock.mock.calls[3][0]).toBe('/api/tenant-test/registration/password-reset/start');
    expect(fetchMock.mock.calls[4][0]).toBe('/api/tenant-test/registration/password-reset/verification-code');
  });

  it('响应丢失不自动重发，下一次显式动作先恢复且不传播原错误', async () => {
    fetchMock.mockResolvedValueOnce(start()).mockRejectedValueOnce(new Error('private request context'));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    await expect(flow.sendCode('public@example.test')).rejects.toThrow('公开账号请求未完成');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fetchMock.mockResolvedValueOnce(reply(grant('SEND_CODE'))).mockResolvedValueOnce(reply(grant('COMPLETE')));
    await flow.sendCode('public@example.test');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/tenant-test/registration/recover');
  });

  it('同步单飞阻止同帧重复初始化', async () => {
    let resolveStart: (value: Response) => void = () => undefined;
    fetchMock.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveStart = resolve;
      }),
    );
    fetchMock.mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    const first = flow.sendCode('public@example.test');
    await expect(flow.sendCode('public@example.test')).rejects.toThrow('正在处理中');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveStart(start());
    await first;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('清理后拒绝在途旧响应重新填充页面凭证', async () => {
    let resolveStart: (value: Response) => void = () => undefined;
    fetchMock.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveStart = resolve;
      }),
    );
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    const pending = flow.sendCode('public@example.test');
    flow.clear();
    resolveStart(start());
    await expect(pending).rejects.toThrow('公开账号请求未完成');
    await expect(flow.complete({ identifier: 'public@example.test' })).rejects.toThrow('流程已失效');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('切换租户后清理旧流程，不能向新租户提交旧证明', async () => {
    let tenant = 'tenant-test';
    fetchMock.mockResolvedValueOnce(start()).mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => tenant, 'registration');
    await flow.sendCode('public@example.test');
    tenant = 'tenant-next';
    await expect(flow.complete({ identifier: 'public@example.test' })).rejects.toThrow('流程已失效');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fetchMock.mockResolvedValueOnce(start()).mockResolvedValueOnce(reply(grant('COMPLETE')));
    await flow.sendCode('public@example.test');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/tenant-next/registration/start');
    expect(fetchMock.mock.calls[2][1].headers).not.toHaveProperty('X-Public-Account-CSRF');
    expect(fetchMock.mock.calls[2][1].headers).not.toHaveProperty('X-Public-Account-Ticket');
  });

  it.each(['https://other.example.test', '//other.example.test', '/\\other.example.test'])(
    '外部或反斜杠代理配置拒绝，不向其他源交付证明: %s',
    async (base) => {
      vi.stubEnv('VITE_APP_BASE_API', base);
      const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
      await expect(flow.sendCode('public@example.test')).rejects.toThrow('同源代理');
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});

describe('公开账号人机挑战', () => {
  const salt = 'c2FsdDIwMjYxMDI0';
  const preimage = 7;
  const toHex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const sha256Hex = async (input: string) => toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)));
  const buildPayload = async () => {
    const challengeHex = await sha256Hex(`${salt}:${preimage}`);
    return JSON.stringify({
      algorithm: 'SHA-256',
      challenge: challengeHex,
      maxnumber: 5000,
      salt,
      expiresAt: Math.floor(Date.now() / 1000) + 120,
      binding: { tenant: 'tenant-test', purpose: 'registration', flowId: 'flow-test', action: 'SEND_CODE' },
      signature: 'public-test-signature',
    });
  };
  const startWithChallenge = async () =>
    reply({
      flowId: 'flow-test',
      csrfToken: 'public-test-csrf',
      ...grant('SEND_CODE'),
      challengeRequired: true,
      challenge: { payload: await buildPayload(), expiresIn: 120 },
    });
  const solver = async (payload: string) =>
    (await import('./public-account-challenge')).solvePublicAccountChallenge({ payload, expiresIn: 120 });

  it('挑战启用时自动求解并在发码请求回传应答', async () => {
    fetchMock.mockResolvedValueOnce(await startWithChallenge()).mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    await flow.sendCode('public@example.test');
    const sent = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(sent.challengeResponse).toBeTruthy();
    const decoded = JSON.parse(atob(sent.challengeResponse as string));
    expect(decoded.number).toBe(preimage);
  });

  it('挑战消费后重试会重新 start 换发新挑战', async () => {
    fetchMock.mockResolvedValueOnce(await startWithChallenge()).mockResolvedValueOnce(reply(grant('COMPLETE')));
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    await flow.sendCode('public@example.test');
    // 重试：先恢复许可，再 start 换发新挑战，最后发码。
    fetchMock
      .mockResolvedValueOnce(reply(grant('SEND_CODE')))
      .mockResolvedValueOnce(await startWithChallenge())
      .mockResolvedValueOnce(reply(grant('COMPLETE')));
    await flow.sendCode('public@example.test');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/tenant-test/registration/recover');
    expect(fetchMock.mock.calls[3][0]).toBe('/api/tenant-test/registration/start');
    expect(fetchMock.mock.calls[4][0]).toBe('/api/tenant-test/registration/verification-code');
    const first = JSON.parse(atob(JSON.parse(fetchMock.mock.calls[1][1].body).challengeResponse));
    const second = JSON.parse(atob(JSON.parse(fetchMock.mock.calls[4][1].body).challengeResponse));
    expect(first.number).toBe(preimage);
    expect(second.number).toBe(preimage);
  });

  it('挑战格式无效直接抛出，不发送发码请求', async () => {
    fetchMock.mockResolvedValueOnce(
      reply({
        flowId: 'flow-test',
        csrfToken: 'public-test-csrf',
        ...grant('SEND_CODE'),
        challengeRequired: true,
        challenge: { payload: '{"algorithm":"MD5"}', expiresIn: 120 },
      }),
    );
    const flow = new PublicAccountFlow(() => 'tenant-test', 'registration');
    await expect(flow.sendCode('public@example.test')).rejects.toThrow('人机挑战格式无效');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('求解器可独立复用并通过导出契约求解', async () => {
    const payload = await buildPayload();
    const solved = await solver(payload);
    const decoded = JSON.parse(atob(solved));
    expect(decoded.number).toBe(preimage);
    await expect(solver('not-json')).rejects.toThrow('人机挑战格式无效');
  });
});
