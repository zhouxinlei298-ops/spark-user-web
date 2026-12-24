/**
 * 租户 Flow 管理 API (V2)
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { FlowGraph } from '@/views/flow/components/flow-simulator/types';
import type { SnowflakeId } from './ids';
import type {
  FlowDraftGraphUpdate,
  FlowDraftGraphValidationResult,
  FlowDraftMutationPreview,
  FlowExecution,
  FlowGroup,
  PlatformFlowVersion,
  ValidationResult,
} from './platform-flow';

const BASE = '/admin/tenant/auth-flows';

export type SelectionMode = 'INHERIT_DEFAULT' | 'CUSTOM';

export interface TenantFlowSelection {
  id: SnowflakeId;
  tenantId: string;
  flowType: string;
  selectionMode: SelectionMode;
  customFlowKey?: string;
  lockVersion: number;
  changedAt?: string;
}

export interface TenantFlowVersion {
  id: SnowflakeId;
  tenantId: string;
  flowKey: string;
  flowType: string;
  version: number;
  status: 'DRAFT' | 'PUBLISHED' | 'RETIRED';
  enabled: boolean;
  currentPublished?: boolean;
  displayName?: string;
  description?: string;
  contentHash?: string;
  derivedFromDefaultKey?: string;
  derivedFromDefaultVersion?: number;
  lockVersion: number;
  publishedAt?: string;
}

export interface TenantDraftDetail extends TenantFlowVersion {
  executions: FlowExecution[];
  /** 显式组定义；租户自定义流程与平台默认流程共用同一组模型。 */
  groups?: FlowGroup[];
  edges?: Array<{
    id?: SnowflakeId;
    sourceFlowNodeKey?: string;
    targetFlowNodeKey?: string;
    outcome?: string;
    label?: string;
    sortNo?: number;
  }>;
}

export interface DiffResult {
  tenantVersion: TenantFlowVersion | null;
  tenantExecutions: FlowExecution[];
  platformVersion: PlatformFlowVersion | null;
  platformExecutions: FlowExecution[];
  contentMatch: boolean;
}

export function getSelections() {
  return httpClient.get<TenantFlowSelection[]>({ url: `${BASE}/selections`, params: {} });
}

export function getDrafts() {
  return httpClient.get<TenantFlowVersion[]>({ url: `${BASE}/drafts` });
}

export function customize(tenantId: string, flowType: string) {
  return httpClient.post<TenantFlowVersion>({ url: `${BASE}/${flowType}/customize`, params: { tenantId } });
}

export function getDraft(id: SnowflakeId) {
  return httpClient.get<TenantDraftDetail>({ url: `${BASE}/drafts/${id}` });
}

export function getDraftGraph(id: SnowflakeId) {
  return httpClient.get<FlowGraph>({ url: `${BASE}/drafts/${id}/graph`, params: { graphContract: 2 } });
}

/** 原子保存租户草稿的元数据和任务编排；结果边由服务端编译。 */
export function updateDraftGraph(id: SnowflakeId, data: FlowDraftGraphUpdate) {
  return httpClient.put<boolean>({ url: `${BASE}/drafts/${id}/graph`, data });
}

export function removeDraftNode(id: SnowflakeId, flowNodeKey: string, lockVersion?: number) {
  return httpClient.delete<FlowGraph>({ url: `${BASE}/drafts/${id}/nodes/${flowNodeKey}`, params: { lockVersion } });
}

export function updateDraftNodeCondition(
  id: SnowflakeId,
  flowNodeKey: string,
  data: {
    conditionEvaluatorId?: string;
    lockVersion?: number;
  },
) {
  return httpClient.put<FlowGraph>({ url: `${BASE}/drafts/${id}/nodes/${flowNodeKey}/condition`, data });
}

/** 校验待保存的完整租户草稿图，但不修改服务端草稿。 */
export function validateDraftGraph(id: SnowflakeId, data: FlowDraftGraphUpdate) {
  return httpClient.post<FlowDraftGraphValidationResult>({ url: `${BASE}/drafts/${id}/graph:validate`, data });
}

/** 预检租户草稿图的节点变更影响，绝不自动重连边。 */
export function previewDraftGraphMutation(id: SnowflakeId, data: FlowDraftGraphUpdate) {
  return httpClient.post<FlowDraftMutationPreview>({ url: `${BASE}/drafts/${id}/graph:preview-mutation`, data });
}

export function validateDraft(id: SnowflakeId) {
  return httpClient.post<ValidationResult>({ url: `${BASE}/drafts/${id}/validate` });
}

export function deleteDraft(id: SnowflakeId) {
  return httpClient.delete<boolean>({ url: `${BASE}/drafts/${id}` });
}

export function publishDraft(id: SnowflakeId, lockVersion?: number) {
  return httpClient.post<TenantFlowVersion>({ url: `${BASE}/drafts/${id}/publish`, params: { lockVersion } });
}

export function restoreDefault(tenantId: string, flowType: string) {
  return httpClient.post<boolean>({ url: `${BASE}/${flowType}/restore-default`, params: { tenantId } });
}

export function diffWithDefault(tenantId: string, flowType: string) {
  return httpClient.get<DiffResult>({ url: `${BASE}/${flowType}/diff-default`, params: { tenantId } });
}

export function getResolvedGraph(tenantId: string, flowType: string) {
  return httpClient.get<FlowGraph>({ url: `${BASE}/${flowType}/resolved-graph`, params: { tenantId, graphContract: 2 } });
}

export function getVersionHistory(tenantId: string, flowKey: string) {
  return httpClient.get<TenantFlowVersion[]>({ url: `${BASE}/${flowKey}/versions`, params: { tenantId } });
}
