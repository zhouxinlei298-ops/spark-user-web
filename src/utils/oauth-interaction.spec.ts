import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  attemptInteractionRecovery,
  beginPasskeyAuthentication,
  clearRecentInteractionRecoveryAttempt,
  completePasskeyVerification,
  interactionRecoveryUrl,
  isConditionalMediationAvailable,
  navigateToAuthorizationLocation,
  navigateToAuthorizationResult,
  navigateToInteractionRecovery,
  resolveInteractionContinuation,
  verifyOptionalInteractionTenant,
  hasRecentInteractionRecoveryAttempt,
  setInteractionSoftNavigator,
  type SparkIamInteractionParameters,
} from './oauth-interaction';
import { createOAuthProtocolError, describeOAuthProtocolError } from './oauth-protocol-error';

const httpClientMock = vi.hoisted(() => ({ postNoAuth: vi.fn(), getNoAuth: vi.fn() }));

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: httpClientMock }));

describe('OAuth authorization result navigation', () => {
  afterEach(() => {
    httpClientMock.postNoAuth.mockReset();
    httpClientMock.getNoAuth.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  function stubWebAuthn(get: ReturnType<typeof vi.fn>) {
    vi.stubGlobal('window', {
      PublicKeyCredential: function PublicKeyCredential() {
        /* 能力探测只判断 typeof，构造器保持空实现 */
      },
      location: { origin: 'https://console.example.test', assign: vi.fn() },
    });
    vi.stubGlobal('navigator', { credentials: { get } });
  }

  /** 条件式 UI（决策 D6）：能力探测与"被取消"语义。 */
  describe('conditional passkey mediation', () => {
    it('reports unavailable when the browser lacks the capability', async () => {
      vi.stubGlobal('window', {
        PublicKeyCredential: function PublicKeyCredential() {
          /* 能力探测只判断 typeof，构造器保持空实现 */
        },
      });
      vi.stubGlobal('navigator', { credentials: { get: vi.fn() } });

      await expect(isConditionalMediationAvailable()).resolves.toBe(false);
    });

    it('reports available when the browser supports conditional mediation', async () => {
      vi.stubGlobal('window', {
        PublicKeyCredential: Object.assign(
          function PublicKeyCredential() {
            /* 能力探测只判断 typeof，构造器保持空实现 */
          },
          { isConditionalMediationAvailable: vi.fn().mockResolvedValue(true) },
        ),
      });
      vi.stubGlobal('navigator', { credentials: { get: vi.fn() } });

      await expect(isConditionalMediationAvailable()).resolves.toBe(true);
    });

    it('treats a conditional cancellation as dismissed instead of a failure', async () => {
      const abort = new DOMException('aborted', 'AbortError');
      const get = vi.fn().mockRejectedValue(abort);
      stubWebAuthn(get);
      (window.PublicKeyCredential as unknown as Record<string, unknown>).isConditionalMediationAvailable = vi.fn().mockResolvedValue(true);
      httpClientMock.postNoAuth.mockResolvedValue({
        challengeId: 'challenge-1',
        publicKey: { challenge: 'Y2hhbGxlbmdl' },
      });

      await expect(beginPasskeyAuthentication({ interactionId: 'i-1', csrfToken: 'c-1' }, { conditional: true })).rejects.toMatchObject({
        code: 'webauthn_conditional_dismissed',
      });
      expect(get).toHaveBeenCalledWith(expect.objectContaining({ mediation: 'conditional' }));
    });
  });

  const interaction: SparkIamInteractionParameters = {
    interactionId: 'interaction-1',
    csrfToken: 'csrf-1',
  };

  function stubWindow() {
    const assign = vi.fn();
    const replace = vi.fn();
    const sessionStorage = {
      store: new Map<string, string>(),
      getItem: vi.fn((key: string) => sessionStorage.store.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => sessionStorage.store.set(key, value)),
      removeItem: vi.fn((key: string) => sessionStorage.store.delete(key)),
    };
    vi.stubGlobal('window', {
      location: {
        origin: 'https://console.example.test',
        assign,
        replace,
      },
      sessionStorage,
    });
    return { assign, replace, sessionStorage };
  }

  it('allows HTTP callback hosts for internal deployments', () => {
    const { assign } = stubWindow();

    navigateToAuthorizationLocation('http://spark-user-web.apollo-dev.svc.cluster.local/oauth/callback');
    navigateToAuthorizationLocation('http://internal.example/oauth/callback');

    expect(assign).toHaveBeenCalledTimes(2);
  });

  it('still rejects malformed callback URLs', () => {
    stubWindow();

    expect(() => navigateToAuthorizationLocation('http://spark-user-web.apollo-dev.svc.cluster.local@evil.example/oauth/callback')).toThrow(
      '不安全的跳转地址',
    );
    expect(() => navigateToAuthorizationLocation('file:///tmp/redirect')).toThrow('不安全的跳转地址');
  });

  it('allows HTTPS and loopback HTTP locations', () => {
    const { assign } = stubWindow();

    navigateToAuthorizationLocation('https://client.example.test/oauth/callback');
    navigateToAuthorizationLocation('http://localhost:3000/oauth/callback');
    navigateToAuthorizationLocation('http://127.0.0.1:3000/oauth/callback');

    expect(assign).toHaveBeenCalledTimes(3);
  });

  it('builds the recovery endpoint on the OAuth interaction prefix', () => {
    stubWindow();
    vi.stubEnv('VITE_APP_BASE_API', '/api');

    expect(interactionRecoveryUrl('interaction-1', 'csrf-1')).toBe(
      'https://console.example.test/api/oauth/interactions/interaction-1/recovery?csrf_token=csrf-1',
    );
  });

  it('navigates top-level to the recovery endpoint without judging recoverability', () => {
    const { replace } = stubWindow();
    vi.stubEnv('VITE_APP_BASE_API', '/api');

    navigateToInteractionRecovery(interaction);

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace.mock.calls[0][0]).toBe('https://console.example.test/api/oauth/interactions/interaction-1/recovery?csrf_token=csrf-1');
  });

  it('marks the current tab so the recovery error page cannot blindly return to the stale page', () => {
    const { sessionStorage } = stubWindow();
    vi.stubEnv('VITE_APP_BASE_API', '/api');
    vi.setSystemTime(1_000);

    navigateToInteractionRecovery(interaction);

    expect(sessionStorage.setItem).toHaveBeenCalledWith('spark.iam.interaction-recovery-attempt', JSON.stringify({ at: 1_000 }));
    expect(hasRecentInteractionRecoveryAttempt()).toBe(true);
    vi.setSystemTime(61_000);
    expect(hasRecentInteractionRecoveryAttempt()).toBe(false);
  });

  it('clears the interaction recovery marker after a valid interaction loads', () => {
    const { sessionStorage } = stubWindow();
    navigateToInteractionRecovery(interaction);

    clearRecentInteractionRecoveryAttempt();

    expect(sessionStorage.removeItem).toHaveBeenCalledWith('spark.iam.interaction-recovery-attempt');
  });

  it('attempts recovery only for interaction-unavailable protocol errors', () => {
    const { replace } = stubWindow();
    vi.stubEnv('VITE_APP_BASE_API', '/api');
    const query = { interaction_id: 'interaction-1', csrf_token: 'csrf-1' };

    expect(attemptInteractionRecovery(createOAuthProtocolError('invalid_interaction', 'expired'), query)).toBe(true);
    expect(replace).toHaveBeenCalledWith('https://console.example.test/api/oauth/interactions/interaction-1/recovery?csrf_token=csrf-1');
  });

  it('keeps business and malformed interaction failures on the local fallback', () => {
    const { replace } = stubWindow();

    expect(
      attemptInteractionRecovery(createOAuthProtocolError('invalid_credentials', 'bad password'), {
        interaction_id: 'interaction-1',
        csrf_token: 'csrf-1',
      }),
    ).toBe(false);
    expect(attemptInteractionRecovery(createOAuthProtocolError('invalid_interaction', 'expired'), {})).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it('starts a Passkey challenge and returns a typed assertion command', async () => {
    const get = vi.fn().mockResolvedValue({
      id: 'credential-id',
      rawId: Uint8Array.from([1, 2, 3]).buffer,
      response: {
        clientDataJSON: Uint8Array.from([4]).buffer,
        authenticatorData: Uint8Array.from([5]).buffer,
        signature: Uint8Array.from([6]).buffer,
        userHandle: Uint8Array.from([7]).buffer,
      },
    });
    stubWebAuthn(get);
    httpClientMock.postNoAuth.mockResolvedValueOnce({
      challengeId: 'challenge-1',
      publicKey: { challenge: 'AQID', rpId: 'console.example.test', timeout: 60000 },
    });

    const command = await beginPasskeyAuthentication(interaction);

    expect(httpClientMock.postNoAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/oauth/interactions/resume',
        data: expect.objectContaining({
          interactionId: interaction.interactionId,
          csrfToken: interaction.csrfToken,
          command: { type: 'authentication.begin', method: 'PASSKEY' },
        }),
      }),
    );
    expect(get).toHaveBeenCalledWith({
      publicKey: expect.objectContaining({
        challenge: expect.any(Uint8Array),
        rpId: 'console.example.test',
      }),
    });
    expect(command).toMatchObject({
      type: 'authentication.complete',
      method: 'PASSKEY',
      proof: {
        kind: 'webauthn_assertion',
        challengeId: 'challenge-1',
        id: 'credential-id',
        rawId: 'AQID',
        clientDataJson: 'BA',
        authenticatorData: 'BQ',
        signature: 'Bg',
        userHandle: 'Bw',
      },
    });
  });

  it('maps browser cancellation to a safe retryable protocol error', async () => {
    const get = vi.fn().mockRejectedValue(new DOMException('contains no assertion data', 'NotAllowedError'));
    stubWebAuthn(get);
    httpClientMock.postNoAuth.mockResolvedValueOnce({
      challengeId: 'challenge-1',
      publicKey: { challenge: 'AQID', rpId: 'console.example.test' },
    });

    await expect(beginPasskeyAuthentication(interaction)).rejects.toMatchObject({ code: 'webauthn_canceled' });
    expect(describeOAuthProtocolError(createOAuthProtocolError('webauthn_canceled', 'signature=secret'), 'fallback')).toBe(
      'Passkey 验证已取消，可重试或使用密码登录',
    );
  });

  it('rejects an incomplete challenge response without calling the browser', async () => {
    const get = vi.fn();
    stubWebAuthn(get);
    httpClientMock.postNoAuth.mockResolvedValueOnce({ publicKey: { challenge: 'AQID' } });

    await expect(beginPasskeyAuthentication(interaction)).rejects.toMatchObject({ code: 'invalid_interaction' });
    expect(get).not.toHaveBeenCalled();
  });

  it('rejects malformed challenge encoding without invoking the authenticator', async () => {
    const get = vi.fn();
    stubWebAuthn(get);
    httpClientMock.postNoAuth.mockResolvedValueOnce({
      challengeId: 'challenge-1',
      publicKey: { challenge: 'not+base64url', rpId: 'console.example.test' },
    });

    await expect(beginPasskeyAuthentication(interaction)).rejects.toMatchObject({ code: 'invalid_request' });
    expect(get).not.toHaveBeenCalled();
  });

  it('maps unsupported browsers and challenge errors to non-sensitive messages', () => {
    vi.stubGlobal('window', { PublicKeyCredential: undefined });
    expect(describeOAuthProtocolError(createOAuthProtocolError('webauthn_unsupported', 'raw assertion'), 'fallback')).toBe(
      '当前浏览器不支持 Passkey，请使用密码登录',
    );
    expect(describeOAuthProtocolError(createOAuthProtocolError('challenge_expired', 'signature=secret'), 'fallback')).toBe(
      'Passkey 登录请求已失效，请重试',
    );
  });

  it('completes second-factor WebAuthn with the server-bound challenge', async () => {
    const get = vi.fn().mockResolvedValue({
      id: 'credential-id',
      rawId: new Uint8Array([1, 2, 3]).buffer,
      response: {
        clientDataJSON: new Uint8Array([4]).buffer,
        authenticatorData: new Uint8Array([5]).buffer,
        signature: new Uint8Array([6]).buffer,
        userHandle: new Uint8Array([7]).buffer,
      },
    });
    stubWebAuthn(get);

    const command = await completePasskeyVerification({
      webauthn: {
        challengeId: 'challenge-9',
        options: { challenge: 'AQID', rpId: 'console.example.test', userVerification: 'required' },
      },
    });

    expect(get).toHaveBeenCalledWith({
      publicKey: expect.objectContaining({
        challenge: expect.any(Uint8Array),
        rpId: 'console.example.test',
        userVerification: 'required',
      }),
    });
    expect(command).toMatchObject({
      type: 'verification.complete',
      method: 'WEBAUTHN',
      proof: {
        kind: 'webauthn_assertion',
        challengeId: 'challenge-9',
        id: 'credential-id',
        rawId: 'AQID',
        clientDataJson: 'BA',
        authenticatorData: 'BQ',
        signature: 'Bg',
        userHandle: 'Bw',
      },
    });
  });

  it('fails closed when the second-factor challenge is missing', async () => {
    const get = vi.fn();
    stubWebAuthn(get);

    await expect(completePasskeyVerification(undefined)).rejects.toMatchObject({
      code: 'invalid_interaction',
    });
    await expect(completePasskeyVerification({ webauthn: { challengeId: 'challenge-9' } })).rejects.toMatchObject({
      code: 'invalid_interaction',
    });
    // 缺少服务端挑战时不得退化为发现式登录
    expect(get).not.toHaveBeenCalled();
  });

  function stubTenantWindow() {
    const assign = vi.fn();
    vi.stubGlobal('window', {
      location: {
        origin: 'https://console.example.test',
        pathname: '/tenant/master/auth/login',
        assign,
      },
    });
    return assign;
  }

  it('navigates to the server-resolved location and appends interaction parameters', () => {
    const assign = stubTenantWindow();

    navigateToAuthorizationResult({
      type: 'verification_required',
      location: 'https://console.example.test/tenant/master/auth/verification',
      interaction_id: 'interaction-9',
      csrf_token: 'csrf-9',
    });

    expect(assign).toHaveBeenCalledTimes(1);
    const target = String(assign.mock.calls[0][0]);
    expect(target).toContain('/tenant/master/auth/verification');
    expect(target).toContain('interaction_id=interaction-9');
    expect(target).toContain('csrf_token=csrf-9');
  });

  it('rejects the retired mfa_required interaction type instead of guessing a page', () => {
    stubTenantWindow();

    expect(() =>
      navigateToAuthorizationResult({
        type: 'mfa_required',
        interaction_id: 'interaction-9',
        csrf_token: 'csrf-9',
      }),
    ).toThrow('授权交互返回结果缺少跳转地址');
  });

  it('falls back to the caller interaction parameters for the server-resolved location', () => {
    const assign = stubTenantWindow();

    navigateToAuthorizationResult(
      { type: 'consent_required', location: 'https://console.example.test/tenant/master/auth/consent' },
      interaction,
    );

    const target = String(assign.mock.calls[0][0]);
    expect(target).toContain('/tenant/master/auth/consent');
    expect(target).toContain('interaction_id=interaction-1');
    expect(target).toContain('csrf_token=csrf-1');
  });
});

describe('optional interaction tenant assertion for self-service pages', () => {
  afterEach(() => {
    httpClientMock.postNoAuth.mockReset();
    httpClientMock.getNoAuth.mockReset();
    vi.unstubAllGlobals();
  });

  function interactionView(tenantSlug: string) {
    return { appId: 'app-1', tenantSlug, appName: 'App', appType: 'WEB', expiresIn: 300 };
  }

  function stubAssign() {
    const assign = vi.fn();
    const replace = vi.fn();
    const sessionStorage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    vi.stubGlobal('window', {
      location: { origin: 'https://auth.example.test', assign, replace },
      sessionStorage,
    });
    return { assign, replace };
  }

  it('passes without interaction parameters and never calls the interaction endpoint', async () => {
    await expect(verifyOptionalInteractionTenant({}, 'tenant-a')).resolves.toBe(true);
    expect(httpClientMock.getNoAuth).not.toHaveBeenCalled();
  });

  it('passes when the interaction tenant matches the page tenant', async () => {
    httpClientMock.getNoAuth.mockResolvedValue(interactionView('tenant-a'));

    await expect(verifyOptionalInteractionTenant({ interaction_id: 'i-1', csrf_token: 'c-1' }, 'tenant-a')).resolves.toBe(true);
    expect(httpClientMock.getNoAuth).toHaveBeenCalledTimes(1);
  });

  it('navigates to the recovery endpoint when the interaction tenant mismatches the page tenant', async () => {
    const { replace } = stubAssign();
    httpClientMock.getNoAuth.mockResolvedValue(interactionView('tenant-b'));

    await expect(verifyOptionalInteractionTenant({ interaction_id: 'i-1', csrf_token: 'c-1' }, 'tenant-a')).resolves.toBe(false);
    expect(replace).toHaveBeenCalledTimes(1);
  });
});

describe('self-service interaction continuation', () => {
  afterEach(() => {
    httpClientMock.getNoAuth.mockReset();
    vi.unstubAllGlobals();
  });

  function stubWindow() {
    const replace = vi.fn();
    vi.stubGlobal('window', {
      location: { origin: 'https://auth.example.test', replace },
      sessionStorage: { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() },
    });
    return replace;
  }

  it('sends users back to the initiating app when interaction parameters are absent', async () => {
    const replace = stubWindow();

    await expect(resolveInteractionContinuation({}, 'tenant-a')).resolves.toEqual({ kind: 'return-app' });
    expect(httpClientMock.getNoAuth).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('continues only when the interaction is active and tenant-matched', async () => {
    const replace = stubWindow();
    httpClientMock.getNoAuth.mockResolvedValue({
      appId: 'app-1',
      tenantSlug: 'tenant-a',
      appName: 'App',
      appType: 'WEB',
      expiresIn: 300,
    });

    await expect(resolveInteractionContinuation({ interaction_id: 'i-1', csrf_token: 'c-1' }, 'tenant-a')).resolves.toEqual({
      kind: 'continue',
      query: { interaction_id: 'i-1', csrf_token: 'c-1' },
    });
    expect(replace).not.toHaveBeenCalled();
  });

  it('navigates service-side recovery for an unavailable tenant-mismatched interaction', async () => {
    const replace = stubWindow();
    httpClientMock.getNoAuth.mockResolvedValue({
      appId: 'app-1',
      tenantSlug: 'tenant-b',
      appName: 'App',
      appType: 'WEB',
      expiresIn: 300,
    });

    await expect(resolveInteractionContinuation({ interaction_id: 'i-1', csrf_token: 'c-1' }, 'tenant-a')).resolves.toEqual({
      kind: 'recovery-navigated',
    });
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('keeps a network failure local without guessing recovery', async () => {
    const replace = stubWindow();
    httpClientMock.getNoAuth.mockRejectedValue(new Error('network down'));

    await expect(resolveInteractionContinuation({ interaction_id: 'i-1', csrf_token: 'c-1' }, 'tenant-a')).resolves.toEqual({
      kind: 'unavailable',
    });
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('same-frontend soft navigation for server-resolved locations', () => {
  afterEach(() => {
    setInteractionSoftNavigator(undefined);
    vi.unstubAllGlobals();
  });

  function stubWindow() {
    const assign = vi.fn();
    vi.stubGlobal('window', { location: { origin: 'https://auth.example.test', assign } });
    return assign;
  }

  it('delegates a same-origin auth page to the soft navigator without a full reload', () => {
    const assign = stubWindow();
    const soft = vi.fn(() => true);
    setInteractionSoftNavigator(soft);

    navigateToAuthorizationLocation('https://auth.example.test/tenant/master/auth/consent?interaction_id=i-1');

    expect(soft).toHaveBeenCalledTimes(1);
    expect(assign).not.toHaveBeenCalled();
  });

  it('falls back to a top-level navigation when the soft navigator declines', () => {
    const assign = stubWindow();
    setInteractionSoftNavigator(vi.fn(() => false));

    navigateToAuthorizationLocation('https://auth.example.test/tenant/master/auth/consent?interaction_id=i-1');

    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('ignores the soft navigator for cross-frontend origins', () => {
    const assign = stubWindow();
    const soft = vi.fn(() => true);
    setInteractionSoftNavigator(soft);

    navigateToAuthorizationLocation('https://other-frontend.example.test/tenant/master/auth/login');

    expect(soft).not.toHaveBeenCalled();
    expect(assign).toHaveBeenCalledTimes(1);
  });
});
