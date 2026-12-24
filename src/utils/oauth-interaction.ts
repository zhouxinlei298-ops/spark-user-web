import {
  createOAuthProtocolError,
  describeOAuthProtocolError,
  describePasskeyError as describePasskeyProtocolError,
  getOAuthProtocolErrorCode,
  oauthGetNoAuth,
  oauthPostNoAuth,
  OAuthProtocolError,
} from './oauth-protocol-error';

export interface SparkIamInteractionParameters {
  interactionId: string;
  csrfToken: string;
}

/** 与后端 LoginFlowGroupStateVO 对应的执行组运行期状态。 */
export interface LoginFlowGroupState {
  groupKey: string;
  status?: string;
  displayStatus?: string;
  skipReason?: string;
  selectedExecutionKey?: string;
  nextExecutionIndex?: number;
  attemptCount?: number;
  conditionResult?: boolean;
  conditionEvaluatedAt?: string;
  definitionVersion?: number;
  definitionHash?: string;
  flowVersion?: number;
  updatedAt?: string;
}

export interface AuthorizationInteractionView {
  appId: string;
  tenantSlug?: string;
  appName: string;
  icon?: string;
  appType: string;
  enabledLoginMethods?: string;
  registrationEnabled?: boolean;
  passwordResetEnabled?: boolean;
  rememberMeEnabled?: boolean;
  rememberMeMaxAgeSeconds?: number;
  socialProviders?: Array<{
    providerId: string;
    displayName: string;
  }>;
  verificationRequired?: boolean;
  verificationMethod?: string;
  verificationMethods?: string[];
  verificationMaskedTarget?: string;
  verificationResendAvailable?: boolean;
  verificationResendAfterSeconds?: number;
  /**
   * 附加验证方法的公开挑战数据。
   *
   * <p>WebAuthn 第二因素通过 {@code webauthn} 键携带 challengeId 与
   * PublicKeyCredentialRequestOptions；仅公开参数，不含 secret。</p>
   */
  verificationPublicAttributes?: Record<string, unknown>;
  /**
   * 本次附加验证是否要求先完成凭据绑定（交互内绑定）。
   *
   * <p>为 true 时二维码材料由 {@code verificationPublicAttributes.otpAuthUri} 下发，
   * 用户在同一次登录交互内扫描并提交动态码即完成绑定，不需要已登录会话。</p>
   */
  verificationEnrollmentRequired?: boolean;
  /**
   * 未绑定附加验证凭据时的引导（业务侧配置，来自应用附加验证策略）。
   *
   * <p>框架只下发 `verification_enrollment_required` 协议错误码，产品文案与跳转目标由宿主下发；
   * 未配置时前端回退到内置默认文案与「安全设置」入口。</p>
   */
  verificationEnrollmentGuidance?: {
    message?: string;
    url?: string;
  };
  /**
   * 执行组运行期状态，由服务端核心引擎的 GroupPlanner 判定后下发。
   *
   * <p>{@code displayStatus} 可能是 GROUP_STARTED / GROUP_COMPLETED / GROUP_SKIPPED /
   * SKIPPED_CONDITION / SKIPPED_ALTERNATIVE / ALTERNATIVE_EXHAUSTED；前端只消费，
   * 不在浏览器端推断条件跳过或备选耗尽。</p>
   */
  flowGroups?: LoginFlowGroupState[];
  authenticationMethods?: string[];
  expectedAction?: string;
  scopes?: Array<{ code: string; name: string; description?: string }>;
  expiresIn: number;
}

/**
 * 授权交互 resume / authorize 响应。type 只会是 consent/verification/auto_approve。
 * social_bind_required 不会出现在这里——它只通过登录页 social_result 查询参数传递。
 * location 是服务端解析的可信页面地址；前端不再按 type 推导页面路由。
 */
export interface AuthorizationInteractionResult {
  type?: 'consent_required' | 'verification_required' | 'auto_approve' | string;
  interaction_id?: string;
  csrf_token?: string;
  location?: string;
  verification_resend_after_seconds?: number;
  expires_in?: number;
}

export interface PasskeyAssertionProof {
  kind: 'webauthn_assertion';
  challengeId: string;
  id: string;
  rawId: string;
  clientDataJson: string;
  authenticatorData: string;
  signature: string;
  userHandle?: string;
}

export const describeAuthorizationInteractionError = describeOAuthProtocolError;
export const describePasskeyError = describePasskeyProtocolError;

export function assertAuthorizationInteractionTenant(interaction: AuthorizationInteractionView, expectedTenant: string): void {
  if (!interaction.tenantSlug || interaction.tenantSlug !== expectedTenant) {
    throw createOAuthProtocolError('invalid_interaction', '登录请求与页面租户不一致');
  }
}

export function getAuthorizationInteraction(interactionId: string): Promise<AuthorizationInteractionView> {
  return oauthGetNoAuth(`/oauth/interactions/${encodeURIComponent(interactionId)}`);
}

/**
 * 交互失效只读恢复提示端点的浏览器地址。
 *
 * <p>该端点固定为顶层导航（服务端恒返回 303），因此不能用 XHR 调用；请求前缀与其它
 * OAuth 交互请求同源（{@code VITE_APP_BASE_API}），后端仍为 {@code /oauth/interactions/**}。</p>
 *
 * @param interactionId 交互标识
 * @param csrfToken     交互 CSRF 令牌
 * @returns 绝对地址
 */
export function interactionRecoveryUrl(interactionId: string, csrfToken: string): string {
  const baseApi = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '');
  const url = new URL(`${baseApi}/oauth/interactions/${encodeURIComponent(interactionId)}/recovery`, window.location.origin);
  url.searchParams.set('csrf_token', csrfToken);
  return url.toString();
}

const INTERACTION_RECOVERY_MARKER_KEY = 'spark.iam.interaction-recovery-attempt';
const INTERACTION_RECOVERY_MARKER_TTL_MS = 60_000;

interface InteractionRecoveryMarker {
  at: number;
}

/**
 * 标记“当前标签页刚从失效交互页跳到服务端恢复端点”。
 *
 * <p>恢复端点会继续 303 到回调或受控异常页；该标记只用于异常页避免盲目返回旧认证页。
 * 内容不含 interaction、CSRF、client 或用户信息，短 TTL 且只保存在当前标签页。</p>
 */
export function hasRecentInteractionRecoveryAttempt(): boolean {
  const rawValue = window.sessionStorage.getItem(INTERACTION_RECOVERY_MARKER_KEY);
  if (!rawValue) return false;
  try {
    const marker = JSON.parse(rawValue) as Partial<InteractionRecoveryMarker>;
    return typeof marker.at === 'number' && Date.now() - marker.at < INTERACTION_RECOVERY_MARKER_TTL_MS;
  } catch {
    return false;
  }
}

export function clearRecentInteractionRecoveryAttempt(): void {
  window.sessionStorage.removeItem(INTERACTION_RECOVERY_MARKER_KEY);
}

/**
 * 顶层导航到交互恢复端点。
 *
 * <p>是否真的可恢复由服务端判定（出口 A 回原 Client 已登记回调、出口 B 到受控异常页），前端不判断
 * 租户、不选择 Client、不直接调用管理端 BFF 登录。使用 replace 避免失效认证页留在历史栈，
 * 用户在受控异常页返回时再次触发恢复。</p>
 *
 * @param parameters 授权交互参数（interaction_id + csrf_token）
 */
export function navigateToInteractionRecovery(parameters: SparkIamInteractionParameters): void {
  window.sessionStorage.setItem(INTERACTION_RECOVERY_MARKER_KEY, JSON.stringify({ at: Date.now() } satisfies InteractionRecoveryMarker));
  window.location.replace(interactionRecoveryUrl(parameters.interactionId, parameters.csrfToken));
}

/**
 * 交互内一次性 TOTP 绑定材料（首次绑定二维码）。
 *
 * <p>{@code otpAuthUri} 含一次性 secret，服务端只在同时校验交互标识与 CSRF 令牌后返回；
 * 前端必须本地渲染，禁止转发到任何第三方二维码或短链服务。</p>
 */
export interface AuthorizationTotpEnrollment {
  otpAuthUri: string;
  expiresIn?: number;
}

/**
 * 读取本次交互内的一次性 TOTP 绑定材料。
 *
 * <p>材料不随交互展示模型下发，需要携带 CSRF 令牌单独读取；读取不消费材料，刷新页面仍可取到同一张二维码。</p>
 *
 * @param parameters 授权交互参数（interaction_id + csrf_token）
 * @returns 二维码材料
 */
export function getAuthorizationTotpEnrollment(parameters: SparkIamInteractionParameters): Promise<AuthorizationTotpEnrollment> {
  return oauthGetNoAuth(
    `/oauth/interactions/${encodeURIComponent(parameters.interactionId)}/totp/enrollment` +
      `?${new URLSearchParams({ csrf_token: parameters.csrfToken }).toString()}`,
  );
}

export function postAuthorizationInteraction<T>(url: string, data: Record<string, unknown>): Promise<T> {
  return oauthPostNoAuth<T>({ url, data });
}

export type ResumeCommand =
  | { type: 'authentication.begin'; method: string }
  | {
      type: 'authentication.complete';
      method: string;
      proof:
        | { kind: 'password'; username: string; password: string }
        | { kind: 'social_callback'; providerId: string; callbackReference: string }
        | PasskeyAssertionProof;
    }
  | { type: 'verification.begin'; method: string }
  | {
      type: 'verification.complete';
      method: 'TOTP' | 'SMS_OTP' | 'RECOVERY_CODE' | 'WEBAUTHN';
      proof: { kind: 'otp' | 'recovery_code'; value: string } | PasskeyAssertionProof;
    }
  | { type: 'verification.resend'; method: string };

export function resumeWithCommand<T>(interaction: SparkIamInteractionParameters, command: ResumeCommand): Promise<T> {
  return postAuthorizationInteraction<T>('/oauth/interactions/resume', {
    interactionId: interaction.interactionId,
    csrfToken: interaction.csrfToken,
    command,
  });
}

export function isWebAuthnAvailable(): boolean {
  return typeof window.PublicKeyCredential === 'function' && Boolean(navigator.credentials?.get);
}

/**
 * 浏览器是否支持 WebAuthn Conditional UI（输入框内联 Passkey 自动填充）。
 *
 * <p>决策 D6：登录页启用条件式 UI。不支持时静默回退到「Passkey 登录」按钮，不影响其它登录方式。</p>
 */
export async function isConditionalMediationAvailable(): Promise<boolean> {
  if (!isWebAuthnAvailable()) {
    return false;
  }
  const capability = window.PublicKeyCredential as
    | (typeof PublicKeyCredential & {
        isConditionalMediationAvailable?: () => Promise<boolean>;
      })
    | undefined;
  if (typeof capability?.isConditionalMediationAvailable !== 'function') {
    return false;
  }
  try {
    return (await capability.isConditionalMediationAvailable()) === true;
  } catch {
    return false;
  }
}

function passkeyBrowserError(error: unknown, conditional = false): OAuthProtocolError {
  const name = typeof DOMException !== 'undefined' && error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'AbortError') {
    // 条件式 UI 的取消是"用户改用其它方式"的正常路径，标记为可静默忽略。
    return createOAuthProtocolError(
      conditional ? 'webauthn_conditional_dismissed' : 'webauthn_canceled',
      conditional ? 'Passkey 自动填充未选择' : 'Passkey 验证已取消',
    );
  }
  return createOAuthProtocolError('webauthn_failed', 'Passkey 验证未完成，请重试');
}

function decodeBase64Url(value: unknown): Uint8Array {
  if (typeof value !== 'string' || !value || /[+/]/.test(value)) {
    throw createOAuthProtocolError('invalid_request', 'WebAuthn challenge 数据无效');
  }
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function encodeBase64Url(value: ArrayBuffer): string {
  const bytes = new Uint8Array(value);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function browserPublicKeyOptions(options: Record<string, unknown>): PublicKeyCredentialRequestOptions {
  const source = (options.publicKey && typeof options.publicKey === 'object' ? options.publicKey : options) as Record<string, unknown>;
  const allowCredentials = Array.isArray(source.allowCredentials)
    ? source.allowCredentials.map((credential) => {
        const item = credential as Record<string, unknown>;
        return { ...item, id: decodeBase64Url(item.id) };
      })
    : undefined;
  return {
    ...source,
    challenge: decodeBase64Url(source.challenge),
    allowCredentials,
  } as PublicKeyCredentialRequestOptions;
}

export interface PasskeyAuthenticationOptions {
  /**
   * 使用 Conditional UI（条件式 UI）：`mediation: 'conditional'` 且不弹出阻断式对话框。
   *
   * <p>条件式请求在用户改用其它方式登录时会以取消结束，调用方必须把它当作"未选择"静默忽略，
   * 而不是当成错误展示。</p>
   */
  conditional?: boolean;
  /** 用于在用户改用其它登录方式时中断条件式请求（`CredentialRequestOptions.signal`）。 */
  signal?: AbortSignal;
}

export async function beginPasskeyAuthentication(
  interaction: SparkIamInteractionParameters,
  options: PasskeyAuthenticationOptions = {},
): Promise<ResumeCommand> {
  if (!isWebAuthnAvailable()) throw createOAuthProtocolError('webauthn_unsupported', '当前浏览器不支持 Passkey');
  const challenge = await resumeWithCommand<{
    challengeId?: string;
    publicKey?: Record<string, unknown>;
  }>(interaction, { type: 'authentication.begin', method: 'PASSKEY' });
  if (!challenge.challengeId || !challenge.publicKey) {
    throw createOAuthProtocolError('invalid_interaction', 'Passkey 登录请求已失效，请重新发起登录');
  }
  let assertion: PublicKeyCredential | null;
  try {
    assertion = await navigator.credentials
      .get({
        publicKey: browserPublicKeyOptions(challenge.publicKey),
        ...(options.conditional ? { mediation: 'conditional' as CredentialMediationRequirement } : {}),
        ...(options.signal ? { signal: options.signal } : {}),
      })
      .then((credential) => credential as PublicKeyCredential | null);
  } catch (error) {
    if (error instanceof OAuthProtocolError) {
      throw error;
    }
    // 条件式 UI 被用户取消（切换输入/使用其它方式）不是错误，交由调用方静默处理。
    throw passkeyBrowserError(error, options.conditional === true);
  }
  const response = assertion?.response as AuthenticatorAssertionResponse | undefined;
  if (!assertion || !response?.authenticatorData || !response.signature) {
    throw createOAuthProtocolError('webauthn_canceled', 'Passkey 验证未完成');
  }
  const { userHandle } = response;
  return {
    type: 'authentication.complete',
    method: 'PASSKEY',
    proof: {
      kind: 'webauthn_assertion',
      challengeId: String(challenge.challengeId || ''),
      id: assertion.id,
      rawId: encodeBase64Url(assertion.rawId),
      clientDataJson: encodeBase64Url(response.clientDataJSON),
      authenticatorData: encodeBase64Url(response.authenticatorData),
      signature: encodeBase64Url(response.signature),
      userHandle: userHandle ? encodeBase64Url(userHandle) : undefined,
    },
  };
}

function singleQueryValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/**
 * 使用服务端下发的 WebAuthn 第二因素挑战完成 assertion。
 *
 * <p>与第一因素的 {@link beginPasskeyAuthentication} 不同：本流程不发起发现式登录，
 * 而是使用已认证主体绑定的 challenge，因此必须携带服务端下发的
 * {@code challengeId} 与 {@code PublicKeyCredentialRequestOptions}（含 allowCredentials）。
 * 缺少任一参数都 fail-closed，不退化为发现式流程。</p>
 *
 * @param publicAttributes 交互返回的公开挑战数据
 * @returns verification.complete 命令
 */
export async function completePasskeyVerification(publicAttributes: Record<string, unknown> | undefined): Promise<ResumeCommand> {
  if (!isWebAuthnAvailable()) {
    throw createOAuthProtocolError('webauthn_unsupported', '当前浏览器不支持 Passkey');
  }
  const webauthn = publicAttributes?.webauthn as Record<string, unknown> | undefined;
  const challengeId = typeof webauthn?.challengeId === 'string' ? webauthn.challengeId : '';
  const options = webauthn?.options as Record<string, unknown> | undefined;
  if (!challengeId || !options) {
    throw createOAuthProtocolError('invalid_interaction', 'Passkey 验证请求已失效，请重新选择验证方式');
  }
  let assertion: PublicKeyCredential | null;
  try {
    assertion = await navigator.credentials
      .get({ publicKey: browserPublicKeyOptions(options) })
      .then((credential) => credential as PublicKeyCredential | null);
  } catch (error) {
    if (error instanceof OAuthProtocolError) {
      throw error;
    }
    throw passkeyBrowserError(error);
  }
  const response = assertion?.response as AuthenticatorAssertionResponse | undefined;
  if (!assertion || !response?.authenticatorData || !response.signature) {
    throw createOAuthProtocolError('webauthn_canceled', 'Passkey 验证未完成');
  }
  const { userHandle } = response;
  return {
    type: 'verification.complete',
    method: 'WEBAUTHN',
    proof: {
      kind: 'webauthn_assertion',
      challengeId,
      id: assertion.id,
      rawId: encodeBase64Url(assertion.rawId),
      clientDataJson: encodeBase64Url(response.clientDataJSON),
      authenticatorData: encodeBase64Url(response.authenticatorData),
      signature: encodeBase64Url(response.signature),
      userHandle: userHandle ? encodeBase64Url(userHandle) : undefined,
    },
  };
}

/**
 * 同前端软导航回调：服务端下发的 location 与当前 SPA 同源同应用时，由路由器做客户端跳转
 * （省掉整页重载）；返回 false 表示不接管，调用方回退顶层导航。多前端落点契约不变——
 * location 仍由服务端解析，跨 origin 一律顶层跳转。
 */
export type InteractionSoftNavigator = (target: URL) => boolean;

let interactionSoftNavigator: InteractionSoftNavigator | undefined;

/**
 * 注册/注销软导航回调（应用装配时调用一次）。
 *
 * @param navigator 软导航回调；传 undefined 注销
 */
export function setInteractionSoftNavigator(navigator: InteractionSoftNavigator | undefined): void {
  interactionSoftNavigator = navigator;
}

export function navigateToAuthorizationLocation(location: string): void {
  const url = new URL(location, window.location.origin);
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.username || url.password || url.hash) {
    throw createOAuthProtocolError('invalid_request', '授权交互返回了不安全的跳转地址');
  }

  // 同源且软导航回调接管时走 SPA 路由；跨前端/未注册一律顶层导航（最终合法性
  // 由授权服务端登记的 redirect URI 校验保证，内网 HTTP 主机名同样放行）。
  if (url.origin === window.location.origin && interactionSoftNavigator?.(url)) {
    return;
  }
  window.location.assign(url.toString());
}

export function readSparkIamInteractionParameters(query: Record<string, unknown>): SparkIamInteractionParameters {
  const interactionId = singleQueryValue(query.interaction_id);
  const csrfToken = singleQueryValue(query.csrf_token);
  if (!interactionId || !csrfToken) {
    throw createOAuthProtocolError('invalid_interaction', '授权交互已失效，请重新发起登录');
  }
  return { interactionId, csrfToken };
}

/**
 * 统一判断并发起交互失效恢复。
 *
 * <p>只有会话类协议错误（`invalid_interaction` / `not_found`）才导航到服务端只读恢复端点；
 * 密码错误、业务校验失败、网络异常不触发恢复。是否真的可恢复由服务端判定，
 * 前端不读取失效分类，也不选择 Client。</p>
 */
export function attemptInteractionRecovery(error: unknown, query: Record<string, unknown>): boolean {
  const code = getOAuthProtocolErrorCode(error);
  if (code !== 'invalid_interaction' && code !== 'not_found') {
    return false;
  }
  try {
    navigateToInteractionRecovery(readSparkIamInteractionParameters(query));
    return true;
  } catch {
    return false;
  }
}

/**
 * 认证交互上下文透传
 *
 * <p>登录、注册、找回密码属于同一次授权交互下的页面；页面之间跳转必须携带
 * {@code interaction_id} 与 {@code csrf_token}，否则目标页读不到交互参数，
 * 会直接落到「登录请求无法继续」状态。这里只透传交互参数，
 * 不把 social_result 等一次性参数带到其它页面。</p>
 *
 * @param query 当前路由查询参数
 * @returns 仅包含交互参数的查询对象；没有交互上下文时返回空对象
 */
export function interactionNavigationQuery(query: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {};
  const interactionId = singleQueryValue(query.interaction_id);
  const csrfToken = singleQueryValue(query.csrf_token);
  if (interactionId) result.interaction_id = interactionId;
  if (csrfToken) result.csrf_token = csrfToken;
  return result;
}

/**
 * 自助页（注册/找回密码）的条件化租户断言。
 *
 * <p>这两类页面既会从登录链接携带交互参数进入，也支持无交互的独立自助场景：
 * 仅当 URL 携带授权交互参数时才拉取交互并校验页面租户一致，无参数时直接放行，
 * 不打断独立注册/找回。会话类失效（交互失效/租户错配）时发起服务端恢复导航。</p>
 *
 * @returns true = 校验通过或无需校验（含网络错误，页面仍可自助使用）；
 *          false = 交互不可用且已导航到服务端恢复端点
 */
export async function verifyOptionalInteractionTenant(query: Record<string, unknown>, tenant: string): Promise<boolean> {
  let parameters: SparkIamInteractionParameters;
  try {
    parameters = readSparkIamInteractionParameters(query);
  } catch {
    // 无交互参数：独立自助场景，不涉及授权交互。
    return true;
  }
  try {
    const view = await getAuthorizationInteraction(parameters.interactionId);
    assertAuthorizationInteractionTenant(view, tenant);
    return true;
  } catch (error) {
    return !attemptInteractionRecovery(error, query);
  }
}

/**
 * 自助页完成后能否继续原授权交互。
 *
 * <p>注册 / 找回密码可能超过交互 TTL；返回登录前必须重新确认 interaction 仍有效。
 * 不存在交互参数时不提供本地继续入口，交由用户回到发起应用。恢复导航由服务端裁决。</p>
 */
export type InteractionContinuation =
  { kind: 'continue'; query: Record<string, string> } | { kind: 'recovery-navigated' } | { kind: 'return-app' } | { kind: 'unavailable' };

export async function resolveInteractionContinuation(query: Record<string, unknown>, tenant: string): Promise<InteractionContinuation> {
  let parameters: SparkIamInteractionParameters;
  try {
    parameters = readSparkIamInteractionParameters(query);
  } catch {
    return { kind: 'return-app' };
  }

  try {
    const interaction = await getAuthorizationInteraction(parameters.interactionId);
    assertAuthorizationInteractionTenant(interaction, tenant);
    clearRecentInteractionRecoveryAttempt();
    return { kind: 'continue', query: interactionNavigationQuery(query) };
  } catch (error) {
    if (attemptInteractionRecovery(error, query)) {
      return { kind: 'recovery-navigated' };
    }
    return { kind: 'unavailable' };
  }
}

export function navigateToAuthorizationResult(
  result: AuthorizationInteractionResult,
  fallbackInteraction?: SparkIamInteractionParameters,
): void {
  const interactionId = result.interaction_id || fallbackInteraction?.interactionId;
  const csrfToken = result.csrf_token || fallbackInteraction?.csrfToken;
  if (!result.location) {
    throw createOAuthProtocolError('invalid_request', '授权交互返回结果缺少跳转地址');
  }
  if (!interactionId || !csrfToken) {
    throw createOAuthProtocolError('invalid_interaction', '授权交互已失效，请重新发起登录');
  }
  const url = new URL(result.location, window.location.origin);
  url.searchParams.set('interaction_id', interactionId);
  url.searchParams.set('csrf_token', csrfToken);
  navigateToAuthorizationLocation(url.toString());
}

/** 附加验证方法编码的展示顺序，未识别的方法稳定排在已知方法之后。 */
const VERIFICATION_METHOD_ORDER = ['TOTP', 'SMS_OTP', 'RECOVERY_CODE'];

/**
 * 归一化服务端下发的附加验证方法集合：去空、大写、去重并按展示顺序稳定排序。
 *
 * @param methods 服务端下发的允许方法集合
 * @param fallback 集合为空时回退的单方法编码
 * @returns 归一化后的方法编码列表
 */
export function normalizeVerificationMethods(methods: unknown, fallback?: string): string[] {
  const source = Array.isArray(methods) ? methods : [];
  const normalized = source
    .filter((method): method is string => typeof method === 'string' && method.trim().length > 0)
    .map((method) => method.trim().toUpperCase());
  if (normalized.length === 0 && typeof fallback === 'string' && fallback.trim()) {
    normalized.push(fallback.trim().toUpperCase());
  }
  const unique = Array.from(new Set(normalized));
  unique.sort((left, right) => {
    const leftIndex = VERIFICATION_METHOD_ORDER.indexOf(left);
    const rightIndex = VERIFICATION_METHOD_ORDER.indexOf(right);
    if (leftIndex === rightIndex) return left.localeCompare(right);
    if (leftIndex < 0) return 1;
    if (rightIndex < 0) return -1;
    return leftIndex - rightIndex;
  });
  return unique;
}

/**
 * 判断附加验证方法提交的 proof kind。
 *
 * @param method 附加验证方法编码
 * @returns 恢复码返回 recovery_code，其余返回 otp
 */
export function verificationProofKind(method: string): 'otp' | 'recovery_code' | 'webauthn_assertion' {
  const normalized = String(method).toUpperCase();
  if (normalized === 'RECOVERY_CODE') return 'recovery_code';
  if (normalized === 'WEBAUTHN') return 'webauthn_assertion';
  return 'otp';
}
