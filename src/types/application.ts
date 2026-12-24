/** 应用客户端密钥列表记录。 */
export interface ApplicationEndpointView {
  appId: string;
  tenantId: string;
  loginUrl: string;
  registerUrl: string;
  forgotPasswordUrl: string;
  consentUrl: string;
  mfaUrl: string;
  mfaEnrollmentUrl: string;
  authorizationUrl: string;
  userinfoUrl: string;
  discoveryUrl: string;
  issuer: string;
  logoutUrl: string;
  tokenUrl: string;
  jwksUrl: string;
  revokeTokenUrl: string;
  status?: boolean;
}

/** 应用客户端密钥列表记录。 */
export interface ApplicationClientSecretView {
  id: number;
  appId: string;
  secretHint?: string;
  status: 'ACTIVE' | 'RETIRING' | 'REVOKED';
  issuedAt?: string;
  expiresAt?: string;
}

/** 应用客户端密钥签发或轮换请求。 */
export interface ApplicationClientSecretIssueRequest {
  appId: string;
  expiresAt?: string;
}

/** 应用客户端密钥签发结果，仅在签发时返回明文密钥。 */
export interface ApplicationClientSecretIssueResult {
  id: number;
  appId: string;
  secret: string;
  secretHint: string;
  expiresAt?: string;
}

/** 应用认证安全策略。 */
export interface ApplicationSecurityPolicyView {
  id: number;
  appId: string;
  clientAuthMaxAttempts: number;
  credentialAuthMaxAttempts: number;
  attemptWindowSeconds: number;
  lockDurationSeconds: number;
  ipAllowlist?: string;
  ipBlocklist?: string;
}

/** 应用认证安全策略保存或更新请求。 */
export interface ApplicationSecurityPolicyRequest {
  id?: number;
  appId: string;
  clientAuthMaxAttempts: number;
  credentialAuthMaxAttempts: number;
  attemptWindowSeconds: number;
  lockDurationSeconds: number;
  ipAllowlist?: string;
  ipBlocklist?: string;
}

/** 应用附加验证策略（0020 迁移后的模型）。 */
export interface ApplicationVerificationPolicyView {
  appId: string;
  enabled: boolean;
  triggerMode: string;
  triggerScopes: string[];
  allowedVerificationMethods: string[];
  defaultVerificationMethod: string;
  userChoiceAllowed: boolean;
  targetAcr?: string;
  enrollmentGuidanceMessage?: string;
  enrollmentGuidanceUrl?: string;
}

/** 应用附加验证策略更新请求。 */
export interface ApplicationVerificationPolicyRequest {
  appId: string;
  enabled: boolean;
  triggerMode: string;
  triggerScopes: string[];
  allowedVerificationMethods: string[];
  defaultVerificationMethod: string;
  userChoiceAllowed: boolean;
  targetAcr?: string;
  enrollmentGuidanceMessage?: string;
  enrollmentGuidanceUrl?: string;
}

/** 应用令牌策略。 */
export interface ApplicationTokenPolicyView {
  id: number;
  tenantId: string;
  appId: string;
  accessTokenTtlOverride?: number;
  refreshTokenTtlOverride?: number;
  authorizationCodeTtlOverride?: number;
  idTokenTtlOverride?: number;
}

/** 应用令牌策略保存或更新请求。 */
export interface ApplicationTokenPolicyRequest {
  id?: number;
  appId: string;
  accessTokenTtlOverride?: number;
  refreshTokenTtlOverride?: number;
  authorizationCodeTtlOverride?: number;
  idTokenTtlOverride?: number;
}

/** 应用客户端协议策略。 */
export interface ApplicationClientPolicyView {
  id: number;
  tenantId: string;
  appId: string;
  idTokenSignedResponseAlg?: string;
  tokenEndpointAuthSigningAlg?: string;
  tokenEndpointAuthMethod?: string;
  subjectType?: string;
  sectorIdentifierUri?: string;
  jwksUri?: string;
  jwks?: string;
  requireAuthTime?: boolean;
  defaultMaxAgeSeconds?: number;
  defaultAcrValues?: string;
  /** 客户端最低 ACR；低于该等级的授权请求强制升级。 */
  minimumAcrValue?: string;
  /** 客户端自定义 ACR → LoA 秩映射（JSON 对象字符串）；未登记的自定义 URN 按"无法证明"处理。 */
  acrLoaMap?: string;
}

/** 应用客户端协议策略保存或更新请求。 */
export interface ApplicationClientPolicyRequest {
  id?: number;
  appId: string;
  idTokenSignedResponseAlg?: string;
  tokenEndpointAuthSigningAlg?: string;
  tokenEndpointAuthMethod?: string;
  subjectType?: string;
  sectorIdentifierUri?: string;
  jwksUri?: string;
  jwks?: string;
  requireAuthTime?: boolean;
  defaultMaxAgeSeconds?: number;
  defaultAcrValues?: string;
  /** 客户端最低 ACR；低于该等级的授权请求强制升级。 */
  minimumAcrValue?: string;
  /** 客户端自定义 ACR → LoA 秩映射（JSON 对象字符串）；未登记的自定义 URN 按"无法证明"处理。 */
  acrLoaMap?: string;
}

/** 应用授权记录。 */
export interface AuthorizationRecordView {
  id: string;
  registeredClientId: string;
  principalName: string;
  grantType?: string;
  authorizedScopes?: string[];
  issuedAt?: string;
  accessTokenExpiresAt?: string;
  accessTokenInvalidated: boolean;
  hasRefreshToken: boolean;
  tokenFamilyId?: string;
}

/** 可用 OAuth Grant 类型。 */
export interface GrantTypeOption {
  type: string;
  displayName: string;
  standard: boolean;
  refreshTokenEnabled: boolean;
}

/** 应用客户端 Scope 配置。 */
export interface ApplicationClientScopeView {
  id: number;
  appId: string;
  scopeCode: string;
  autoApprove: boolean;
}

/** 应用客户端 Scope 保存或更新请求。 */
export interface ApplicationClientScopeRequest {
  id?: number;
  appId: string;
  scopeCode: string;
  autoApprove: boolean;
}

/** OAuth Scope 管理记录。 */
export interface OauthScopeView {
  scopeCode: string;
  scopeName: string;
  scopeType: string;
  description?: string;
  minAcr?: string;
  isSystemLocked?: boolean;
  consentRequired?: boolean;
  displayOnConsent?: boolean;
  discoveryEnabled?: boolean;
  status?: boolean;
}

/** 认证尝试类型，与授权服务器持久化编码保持一致。 */
export enum ApplicationAuthAttemptType {
  CLIENT_AUTH = 'CLIENT_AUTH',
  RESOURCE_OWNER_CREDENTIAL = 'RESOURCE_OWNER_CREDENTIAL',
}

/** 认证尝试标识类型，与授权服务器持久化编码保持一致。 */
export enum ApplicationAuthAttemptIdentifierType {
  CLIENT_ID = 'CLIENT_ID',
  USERNAME_HASH = 'USERNAME_HASH',
  IP = 'IP',
}

/** 应用认证尝试审计记录。 */
export interface ApplicationAuthAttemptView {
  id: number;
  appId: string;
  identifier: string;
  identifierType: ApplicationAuthAttemptIdentifierType;
  attemptType: ApplicationAuthAttemptType;
  success: boolean;
  occurredAt: string;
}

/** 应用认证尝试审计查询条件。 */
export interface ApplicationAuthAttemptQuery {
  appId: string;
  attemptType?: ApplicationAuthAttemptType;
  identifierType?: ApplicationAuthAttemptIdentifierType;
  success?: boolean;
}
