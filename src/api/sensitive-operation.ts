import { httpClient } from '@sparkzxl/ui-components';
import type {
  SensitiveOperationChallenge,
  SensitiveOperationChallengeParam,
  SensitiveOperationKnowledgeParam,
  SensitiveOperationKnowledgeResult,
  SensitiveOperationVerifyParam,
  SensitiveOperationVerifyResult,
} from '@/types/api';

export type {
  SensitiveOperationChallenge,
  SensitiveOperationChallengeParam,
  SensitiveOperationKnowledgeParam,
  SensitiveOperationKnowledgeResult,
  SensitiveOperationVerifyParam,
  SensitiveOperationVerifyResult,
} from '@/types/api';

/**
 * 敏感操作场景常量（051 方案：与后端注册表枚举名一一对应，CI 断言一致性）。
 *
 * 新增场景必须与后端 SensitiveOperationType 同名登记。
 */
export const SENSITIVE_OPERATION_SCENES = {
  SQL_WORK_ORDER_EXECUTE: 'SQL_WORK_ORDER_EXECUTE',
  DATASOURCE_CONFIG_WRITE: 'DATASOURCE_CONFIG_WRITE',
  WORK_ORDER_TEMPLATE_WRITE: 'WORK_ORDER_TEMPLATE_WRITE',
  SOCIAL_PROVIDER_CONFIG_WRITE: 'SOCIAL_PROVIDER_CONFIG_WRITE',
  OAUTH_SCOPE_WRITE: 'OAUTH_SCOPE_WRITE',
  CLAIM_MAPPER_WRITE: 'CLAIM_MAPPER_WRITE',
  TENANT_POLICY_WRITE: 'TENANT_POLICY_WRITE',
  APPLICATION_CLIENT_WRITE: 'APPLICATION_CLIENT_WRITE',
  OSS_STORAGE_CONFIG_WRITE: 'OSS_STORAGE_CONFIG_WRITE',
  CLIENT_SECRET_GENERATE: 'CLIENT_SECRET_GENERATE',
  CLIENT_SECRET_ROTATE: 'CLIENT_SECRET_ROTATE',
  CLIENT_SECRET_REVOKE: 'CLIENT_SECRET_REVOKE',
  SIGNING_KEY_PUBLISH: 'SIGNING_KEY_PUBLISH',
  SIGNING_KEY_ACTIVATE: 'SIGNING_KEY_ACTIVATE',
  SIGNING_KEY_RETIRE: 'SIGNING_KEY_RETIRE',
  SIGNING_KEY_REVOKE: 'SIGNING_KEY_REVOKE',
  USER_DELETE: 'USER_DELETE',
  USER_PHYSICAL_DELETE: 'USER_PHYSICAL_DELETE',
  USER_PASSWORD_RESET: 'USER_PASSWORD_RESET',
  TENANT_DELETE: 'TENANT_DELETE',
  TENANT_BOOTSTRAP: 'TENANT_BOOTSTRAP',
  ENTERPRISE_DELETE: 'ENTERPRISE_DELETE',
  OSS_STORAGE_CONFIG_DELETE: 'OSS_STORAGE_CONFIG_DELETE',
  APPLICATION_DELETE: 'APPLICATION_DELETE',
  DATA_PROTECTION_MODE_SWITCH: 'DATA_PROTECTION_MODE_SWITCH',
  DATA_PROTECTION_TASK_CREATE: 'DATA_PROTECTION_TASK_CREATE',
  PLATFORM_FLOW_PUBLISH: 'PLATFORM_FLOW_PUBLISH',
  PLATFORM_FLOW_RETIRE: 'PLATFORM_FLOW_RETIRE',
  CLIENT_CONFIG_DRIFT_APPLY: 'CLIENT_CONFIG_DRIFT_APPLY',
} as const;

export type SensitiveOperationScene = keyof typeof SENSITIVE_OPERATION_SCENES;

/** 宿主稳定错误码（与后端 SensitiveOperationErrorCode 一致）。 */
export const SENSITIVE_OPERATION_ERROR_CODES = {
  REQUIRED: 'SENSITIVE_OPERATION_REQUIRED',
  INVALID_REQUEST: 'SENSITIVE_OPERATION_INVALID_REQUEST',
  FACTOR_REQUIRED: 'SENSITIVE_OPERATION_FACTOR_REQUIRED',
  ACR_UNAVAILABLE: 'SENSITIVE_OPERATION_ACR_UNAVAILABLE',
  CODE_INVALID: 'SENSITIVE_OPERATION_CODE_INVALID',
  CHALLENGE_EXPIRED: 'SENSITIVE_OPERATION_CHALLENGE_EXPIRED',
  RATE_LIMITED: 'SENSITIVE_OPERATION_RATE_LIMITED',
  SMS_UNAVAILABLE: 'SENSITIVE_OPERATION_SMS_UNAVAILABLE',
  DISABLED: 'SENSITIVE_OPERATION_DISABLED',
  KNOWLEDGE_INVALID: 'SENSITIVE_OPERATION_KNOWLEDGE_INVALID',
  KNOWLEDGE_REQUIRED: 'SENSITIVE_OPERATION_KNOWLEDGE_REQUIRED',
} as const;

/** 挑战/验证端点由弹窗内自行呈现错误（关闭全局 toast；抛标准化错误携带信封 data）。 */
const SELF_HANDLED_ERROR = { error: { skipHandler: true, throwStandardError: true } } as const;

/** 创建步进挑战（SMS 默认方法时服务端即时发码；发送失败即创建失败）。 */
export function createSensitiveOperationChallenge(data: SensitiveOperationChallengeParam) {
  return httpClient.post<SensitiveOperationChallenge>({
    url: '/admin/sensitive-operation/challenges',
    data,
    ...SELF_HANDLED_ERROR,
  });
}

/** 验证步进挑战（码错返回剩余次数；成功即焚挑战并产出一次性执行证据）。 */
export function verifySensitiveOperationChallenge(challengeId: string, data: SensitiveOperationVerifyParam) {
  return httpClient.post<SensitiveOperationVerifyResult>({
    url: `/admin/sensitive-operation/challenges/${encodeURIComponent(challengeId)}/verify`,
    data,
    ...SELF_HANDLED_ERROR,
  });
}

/** 知识步密码再验证（0013 §3.4：错密与码错共享 5 次预算，密码不落日志）。 */
export function verifySensitiveOperationKnowledge(challengeId: string, data: SensitiveOperationKnowledgeParam) {
  return httpClient.post<SensitiveOperationKnowledgeResult>({
    url: `/admin/sensitive-operation/challenges/${encodeURIComponent(challengeId)}/knowledge`,
    data,
    ...SELF_HANDLED_ERROR,
  });
}
