/**
 * 类型定义统一导出
 * 从 shared-types 重新导出类型，避免重复定义
 */

// ApiResponse 随 HTTP 客户端从 ui-components 导出，其余类型来自 shared-types
export type { ApiResponse } from '@sparkzxl/ui-components';

export type {
  // 通用类型
  UserInfo,
  MenuItem,
  TreeNode,
  // 表单相关
  ButtonRecord,
  LinkRecord,
  SelectOption,
  DatasourceConfig,
  FieldDatasource,
  FieldRecord,
  FormEvent,
  FormRecord,
  // 表格相关
  TableField,
  TableRecord,
  PageParam,
  // 上传文件模型：唯一来源是 shared-types（含 previewUrl），不要再在本仓库另建副本
  UploadFileModel,
} from '@sparkzxl/shared-types';

export type {
  ApplicationAuthAttemptQuery,
  ApplicationAuthAttemptView,
  ApplicationClientPolicyRequest,
  ApplicationClientPolicyView,
  ApplicationClientScopeRequest,
  ApplicationClientScopeView,
  ApplicationClientSecretIssueRequest,
  ApplicationClientSecretIssueResult,
  ApplicationClientSecretView,
  ApplicationSecurityPolicyRequest,
  ApplicationSecurityPolicyView,
  ApplicationTokenPolicyRequest,
  ApplicationTokenPolicyView,
  ApplicationVerificationPolicyRequest,
  ApplicationVerificationPolicyView,
  AuthorizationRecordView,
  GrantTypeOption,
  OauthScopeView,
} from './application';
export { ApplicationAuthAttemptIdentifierType, ApplicationAuthAttemptType } from './application';
export type * from './api';
