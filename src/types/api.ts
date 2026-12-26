import type { UploadFileModel } from '@sparkzxl/shared-types';

/** Dashboard 内容记录。 */
export interface ContentDataRecord {
  x: string;
  y: number;
}

/** Dashboard 热门内容记录。 */
export interface PopularRecord {
  key: number;
  clickNumber: string;
  title: string;
  increases: number;
}

/** 字典记录。 */
export interface DictVO {
  id: string | number;
  dataType: string;
  dataCode?: string;
  dataName: string;
  dataValue: string;
  status?: boolean;
}

/**
 * 字典类别（对应 /admin/dict_category/list 返回的 DictCategoryVO）。
 * 注意：类型编码在 code 上，没有 dataType 字段；字典项的 dataType 等于这里的 code。
 */
export interface DictCategory {
  id?: string | number;
  code?: string;
  name?: string;
  type?: string;
  status?: boolean;
}

/** 字典批量保存项。 */
export interface DictSaveItem {
  dataType: string;
  dataCode: string;
  dataName: string;
  dataValue: string;
  dataTags?: string;
  universalStandardCode?: string;
  remark?: string;
  sort?: number;
  status?: boolean;
}

/** 分页响应。 */
export interface PageResult<T> {
  records: T[];
  total: number;
  current: number;
  size: number;
}

/** Flow 事件 Outbox 记录。 */
export interface FlowEventOutboxVO {
  id: number;
  eventType: string;
  aggregateId: string;
  payload?: string;
  status: string;
  retryCount?: number;
  createdAt?: string;
  sentAt?: string;
}

/** Flow 事件 Outbox 查询条件。 */
export interface FlowEventOutboxDTO {
  eventType?: string;
  aggregateId?: string;
  status?: string;
}

/** Flow 解析审计记录。 */
export interface FlowResolutionAuditVO {
  id: number;
  tenantId?: string;
  clientId?: string;
  flowType: string;
  source: string;
  sourceName?: string;
  flowKey?: string;
  flowName?: string;
  version?: number;
  result: string;
  resultName?: string;
  reason?: string;
  requestId?: string;
  createdAt?: string;
}

/** Flow 解析审计查询条件。 */
export interface FlowResolutionAuditDTO {
  flowType?: string;
  source?: string;
  flowKey?: string;
  result?: string;
  reason?: string;
  requestId?: string;
  clientId?: string;
}

/** 受保护字段揭示审计查询条件。 */
export interface ProtectedFieldRevealAuditQuery {
  current?: number;
  size?: number;
  gatewayCaller?: string;
  requesterCaller?: string;
  ownerType?: string;
  fieldCode?: string;
  purpose?: string;
  resultCode?: string;
  stage?: string;
  correlationId?: string;
  startTime?: string;
  endTime?: string;
}

/** 受保护字段揭示审计元数据。 */
export interface ProtectedFieldRevealAuditRecord {
  id: number;
  tenantId: string;
  gatewayCaller: string;
  requesterCaller: string;
  ownerType: string;
  ownerCount: number;
  fieldCodes: string[];
  purpose: string;
  reasonHash: string;
  correlationId: string;
  resultCode: string;
  stage: string;
  createdAt?: string;
}

/** IAM 可观测事件记录。 */
export interface IamObservabilityEventVO {
  id: number;
  eventId?: string;
  dimension?: string;
  dimensionName?: string;
  eventType?: string;
  eventTypeName?: string;
  result?: string;
  resultName?: string;
  errorCode?: string;
  occurredAt?: string;
  recordedAt?: string;
  correlationId?: string;
  causationId?: string;
  tenantId?: string;
  appId?: string;
  grantType?: string;
  grantTypeName?: string;
  flowKey?: string;
  taskId?: string;
  flowExecutionId?: string;
  attributesJson?: string;
}

/** IAM 可观测事件查询条件。 */
export interface IamObservabilityEventQuery {
  dimension?: string;
  eventType?: string;
  result?: string;
  errorCode?: string;
  correlationId?: string;
  appId?: string;
  grantType?: string;
}

/** 旧版 HTTP 响应结构。 */
export interface HttpResponse<T = unknown> {
  status: number;
  msg: string;
  code: number;
  data: T;
}

/** 消息记录。 */
export interface MessageRecord {
  id: number;
  type: string;
  title: string;
  subTitle: string;
  avatar?: string;
  content: string;
  time: string;
  status: 0 | 1;
  messageType?: number;
}

export type MessageListType = MessageRecord[];

/** 聊天记录。 */
export interface ChatRecord {
  id: number;
  username: string;
  content: string;
  time: string;
  isCollect: boolean;
}

export interface BaseInfoModel {
  activityName: string;
  channelType: string;
  promotionTime: string[];
  promoteLink: string;
}

export interface ChannelInfoModel {
  advertisingSource: string;
  advertisingMedia: string;
  keyword: string[];
  pushNotify: boolean;
  advertisingContent: string;
}

export type UnitChannelModel = BaseInfoModel & ChannelInfoModel;

/** MFA 类型。 */
/** WebAuthn 步进断言选项（服务端签发的公开仪式材料）。 */
export interface SensitiveOperationWebauthnOptions {
  challengeId: string;
  expiresAt?: string;
  options: Record<string, unknown>;
}

/** 敏感操作步进挑战（051：服务端挑战，前端不持有任何 token）。 */
export interface SensitiveOperationChallenge {
  challengeId: string;
  methods: string[];
  defaultMethod: string;
  expiresAt?: string | number;
  summary: string;
  webauthnOptions?: SensitiveOperationWebauthnOptions;
  /** 知识步 hint（0013 §6，按默认方法口径；true=弹窗先进入密码阶段）。 */
  knowledgeRequired?: boolean;
}

/** 敏感操作步进挑战创建参数（hash 由服务端计算，前端只传原始参数）。 */
export interface SensitiveOperationChallengeParam {
  operationType: string;
  operationReference: string;
  params?: Record<string, string>;
  preferredMethod?: string;
}

/** 敏感操作步进验证参数。 */
export interface SensitiveOperationVerifyParam {
  code: string;
  method?: string;
  webauthnAssertion?: string;
}

/** 敏感操作步进知识步（密码再验证）参数（0013 §3.4）。 */
export interface SensitiveOperationKnowledgeParam {
  password: string;
}

/** 敏感操作步进知识步结果。 */
export interface SensitiveOperationKnowledgeResult {
  knowledgeVerified: boolean;
}

/** 敏感操作步进验证结果。 */
export interface SensitiveOperationVerifyResult {
  verified: boolean;
  achievedAcr: string;
  evidenceExpiresAt?: string | number;
}

/** OAuth Scope 管理记录。 */
export interface OauthScopeRecord {
  id: number;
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

/** 组织记录。 */
export interface OrganizationVO {
  id?: number;
  label?: string;
  abbreviation?: string;
  organizationType?: string;
  organizationTypeName?: string;
  parentId?: number;
  parentName?: string;
  sort?: number;
  status?: boolean;
  describe?: string;
  createdBy?: number;
  createdAt?: string;
  updatedBy?: number;
  updatedAt?: string;
  tenantId?: string;
}

/** 个人资料页的演示数据结构。 */

/** Scope Claim Mapper 来源类型。 */
export type ClaimSourceType = 'USER_ATTRIBUTE' | 'USER_PROPERTY' | 'STATIC';

export interface ScopeClaimMapperRecord {
  id?: number;
  scopeCode: string;
  claimName: string;
  sourceType: ClaimSourceType;
  sourceExpr?: string;
  tokenTargets: string;
  consentRequired?: boolean;
  isSystemLocked?: boolean;
  sortOrder?: number;
  enabled?: boolean;
}

/** 安全审计 Outbox 统计。 */
export interface SecurityAuditOutboxMetrics {
  pendingCount: number;
  processingCount: number;
  retryCount: number;
  sentCount: number;
  deadLetterCount: number;
  generatedAt: string;
}

/** 签名密钥状态。 */
export type SigningKeyState = 'PUBLISHED' | 'ACTIVE' | 'RETIRED' | 'REVOKED';

export interface SigningKeyRecord {
  id: number;
  issuer: string;
  keyId: string;
  keyType: string;
  algorithm: string;
  state: SigningKeyState;
  stateVersion: number;
  publishedAt?: string;
  activatedAt?: string;
  retiredAt?: string;
  revokedAt?: string;
  updatedAt?: string;
}

export interface PublishSigningKeyCommand {
  keyId: string;
  reasonCode: string;
  privateJwk: string;
}

export interface SigningKeyLifecycleCommand {
  stateVersion: number;
  reasonCode: string;
}

/** 社交身份源配置。 */
export interface SocialProviderConfig {
  id: number;
  publicId: string;
  providerId: number;
  configCode: string;
  displayName: string;
  displayOrder: number;
  entryMode: string;
  bindingPolicy: string;
  clientId: string;
  allowedScopes?: string;
  adapterSettings?: string;
  secretState: string;
  hasSecret: boolean;
  secretVersion?: number;
  secretUpdatedAt?: string;
  callbackUri: string;
  status: boolean;
}

export interface SocialProviderConfigInput {
  providerId: number;
  configCode: string;
  displayName?: string;
  displayOrder?: number;
  entryMode: string;
  bindingPolicy: string;
  clientId: string;
  allowedScopes?: string;
  adapterSettings?: string;
}

/** 社交身份源目录记录。 */
export interface SocialProvider {
  id: number;
  providerCode: string;
  adapterType: string;
  adapterSource: string;
  displayName: string;
  icon?: string;
  status: boolean;
}

export type SocialProviderUpdateInput = Pick<
  SocialProvider,
  'id' | 'providerCode' | 'adapterType' | 'adapterSource' | 'displayName' | 'icon' | 'status'
>;

export type SocialProviderSaveInput = Omit<SocialProvider, 'id'>;

export interface JustAuthSourceOption {
  value: string;
  label: string;
}

/** 社交账号绑定记录。 */
export interface SocialUserBinding {
  id: number;
  providerCode: string;
  providerConfigPublicId: string;
  boundUserId: number;
  displayName?: string;
  avatar?: string;
  providerSubjectMasked: string;
  status: boolean;
  boundAt?: string;
  profileUpdatedAt?: string;
}

export interface SocialUserBindingQuery {
  providerConfigId?: number;
  boundUserId?: number;
  providerCode?: string;
  status?: boolean;
  boundFrom?: string;
  boundTo?: string;
}

/** 租户审计查询条件。 */
export interface TenantAuditQuery {
  bizNo?: string;
  category?: string;
  operatorId?: string;
  operator?: string;
  requestUrl?: string;
  startTime?: string;
  finishTime?: string;
}

export interface TenantAuditRecord {
  id: number;
  tenantId?: string;
  ip?: string;
  requestUrl?: string;
  bizNo?: string;
  category?: string;
  detail?: string;
  operatorId?: string;
  operator?: string;
  startTime?: string;
  finishTime?: string;
  consumeTime?: number;
  errorMsg?: string;
  traceId?: string;
  createdAt?: string;
}

/** 租户邮件配置。 */
export interface TenantEmailConfigView {
  id: number;
  tenantId: string;
  smtpHost: string;
  smtpPort: number;
  username: string;
  encryption: 'NONE' | 'SSL' | 'TLS';
  fromAddress: string;
  enabled: boolean;
}

export interface TenantEmailConfigRequest {
  id?: number;
  smtpHost?: string;
  smtpPort?: number;
  username?: string;
  password?: string;
  encryption?: 'NONE' | 'SSL' | 'TLS';
  fromAddress?: string;
  enabled?: boolean;
}

/** 租户 SSO 策略。 */
export interface TenantSsoPolicyView {
  id: number;
  tenantId: string;
  idleTimeoutSeconds: number;
  maxLifetimeSeconds: number;
  enabled: boolean;
}

export interface TenantSsoPolicyRequest {
  id?: number;
  idleTimeoutSeconds?: number;
  maxLifetimeSeconds?: number;
  enabled?: boolean;
}

/** IAM 管理中心首页项目记录。 */
export interface MyProjectRecord {
  id: number;
  name: string;
  description: string;
  peopleNumber: number;
  contributors: { name: string; email: string; avatar: string }[];
}

export interface MyTeamRecord {
  id: number;
  avatar: string;
  name: string;
  peopleNumber: number;
}

export interface LatestActivity {
  id: number;
  title: string;
  description: string;
  avatar: string;
}

export interface BasicInfoModel {
  id: string;
  name: string;
  nickname: string;
  email: string;
  gender: string;
  address: string;
  avatar?: string;
}

/** 登录用户自服务资料更新参数；服务端不接收 id / 邮箱 / 手机号。 */
export interface MyProfileUpdate {
  name: string;
  nickname: string;
  gender: string;
  birthdate?: string;
  address?: string;
  /** 结构化头像模型；服务端取首元素稳定引用持久化 */
  avatar?: UploadFileModel[];
}

export interface EnterpriseCertificationModel {
  accountType: number;
  status: number;
  time: string;
  legalPerson: string;
  certificateType: string;
  authenticationNumber: string;
  enterpriseName: string;
  enterpriseCertificateType: string;
  organizationCode: string;
}

export interface CertificationRecord {
  certificationType: number;
  certificationContent: string;
  status: number;
  time: string;
}

export interface UnitCertification {
  enterpriseInfo: EnterpriseCertificationModel;
  record: CertificationRecord[];
}

/** 当前用户资料。 */
export interface PersonalInfo {
  id?: string | number;
  userCode?: string;
  username?: string;
  nickname?: string;
  name?: string;
  gender?: string;
  phoneNumber?: string;
  phoneNumberVerified?: boolean;
  email?: string;
  emailVerified?: boolean;
  birthdate?: string;
  /** 服务端新契约：稳定引用+刷新后短期地址的结构化模型；兼容旧字符串引用 */
  avatar?: string | UploadFileModel[];
  address?: string;
  tenantId?: string;
  userType?: string;
  userTypeName?: string;
  createdAt?: string;
  canSwitchTenant?: boolean;
}

/** 当前用户登录记录。 */
export interface MyLoginLog {
  id?: number | string;
  loginDate?: string;
  success?: boolean;
  requestIp?: string;
  browser?: string;
  browserVersion?: string;
  operatingSystem?: string;
  location?: string;
  description?: string;
}

export interface ForgotPasswordParam {
  phoneNumber: string;
  verificationCode: string;
  password: string;
}

/** 当前用户对 OAuth Client 的授权记录。 */
export interface UserAuthorizationConsent {
  registeredClientId: string;
  clientName?: string;
  tenantId?: string;
  authorizedScopes?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserConsentRecord {
  id?: string | number;
  tenantId?: string;
  userId?: string | number;
  termsVersion?: string;
  acceptedAt?: string;
}

/** 工作台统计。 */
export interface WorkspaceWelcomeStats {
  userCount: number;
  organizationCount: number;
  applicationCount: number;
  roleCount: number;
}

export interface WorkspaceOverviewStats {
  userCount: number;
  organizationCount: number;
  applicationCount: number;
  roleCount: number;
}

export interface AuthAccessStats {
  applicationCount: number;
  applicationClientCount: number;
  applicationScopeCount: number;
  applicationResourceCount: number;
  socialIdentitySourceCount: number;
  socialUserCount: number;
}

export interface LoginTrend {
  date: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
}

export interface SecurityStats {
  todayLoginCount: number;
  monthLoginCount: number;
  monthSuccessLoginCount: number;
  monthFailedLoginCount: number;
  monthLoginSuccessRate: number;
  userMfaCount: number;
  passwordBlockCount: number;
  monthLoginTrend: LoginTrend[];
}

/** 认证与安全统计：应用与客户端一侧今日的授权事件，以及客户端密钥的到期状态。 */
export interface AuthSecurityStats {
  todayAuthorizationCount: number;
  todayTokenIssuedCount: number;
  todayTokenRefreshedCount: number;
  todayTokenRevokedCount: number;
  todayRefreshTokenReplayCount: number;
  todayVerificationFailureCount: number;
  todayClientAuthenticationFailureCount: number;
  /** 刷新令牌重放、附加验证失败、客户端认证失败三类之和，由后端合计。 */
  todaySecurityEventCount: number;
  /** 生效中的密钥总数，包含下面两档。 */
  activeClientSecretCount: number;
  /** 有效到期落在未来 30 天内的密钥数。 */
  expiringClientSecretCount: number;
  expiredClientSecretCount: number;
}

export interface OrganizationStats {
  userCount: number;
  organizationCount: number;
  roleCount: number;
  positionCount: number;
  stationCount: number;
  userGroupCount: number;
  organizationGroupCount: number;
  stationGroupCount: number;
}

export interface EnterpriseStats {
  enterpriseCount: number;
  enterpriseCaCount: number;
}

export interface WorkOrderStats {
  workOrderCount: number;
  pendingWorkOrderCount: number;
  successWorkOrderCount: number;
  failedWorkOrderCount: number;
  workOrderTemplateCount: number;
  workOrderTemplateFieldCount: number;
}

export interface SystemStats {
  menuCount: number;
  resourceCount: number;
  dictCategoryCount: number;
  parameterCount: number;
  datasourceCount: number;
}

export interface WorkspaceStats {
  userCount: number;
  roleCount: number;
  menuCount: number;
  organizationCount: number;
  authAccessStats?: AuthAccessStats;
  securityStats?: SecurityStats;
  organizationStats?: OrganizationStats;
  enterpriseStats?: EnterpriseStats;
  workOrderStats?: WorkOrderStats;
  systemStats?: SystemStats;
}

/** 用户管理 getById 返回的用户详情 */
export interface UserDetail {
  id: string | number;
  userCode?: string;
  userType?: string;
  rbacModel?: string;
  username?: string;
  name?: string;
  nickname?: string;
  organizationIdList?: Array<string | number>;
  roleIdList?: Array<string | number>;
  stationIdList?: Array<string | number>;
  email?: string;
  emailVerified?: boolean;
  birthdate?: string;
  gender?: string;
  phoneNumber?: string;
  phoneNumberVerified?: boolean;
  address?: string;
  /** 服务端 getById 返回的结构化附件模型；无头像时为空数组 */
  avatar?: UploadFileModel[];
  positionStatus?: number;
  status?: boolean;
  rbacData?: unknown;
  customData?: Record<string, unknown> | null;
}
