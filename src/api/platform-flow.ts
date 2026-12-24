/**
 * 平台默认 Flow 管理 API (V2)
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { FlowGraph } from '@/views/flow/components/flow-simulator/types';
import type { SnowflakeId } from './ids';

const BASE = '/admin/platform/auth-flows';

export interface PlatformFlowVersion {
  id: SnowflakeId;
  flowKey: string;
  flowType: string;
  version: number;
  status: 'DRAFT' | 'PUBLISHED' | 'RETIRED';
  statusName: string;
  enabled: boolean;
  currentPublished?: boolean;
  displayName?: string;
  description?: string;
  contentHash?: string;
  lockVersion: number;
  publishedAt?: string;
}

export interface PlatformFlowGroup {
  flowType: string;
  flowTypeName: string;
  published: PlatformFlowVersion | null;
  drafts: PlatformFlowVersion[];
  retired: PlatformFlowVersion[];
}

export interface FlowExecution {
  id?: SnowflakeId;
  flowNodeKey?: string;
  taskId: string;
  taskDisplayName?: string;
  systemRequired?: boolean;
  requirement: string;
  conditionEvaluatorId?: string;
  config?: any;
}

export type FlowGroupRequirement = 'REQUIRED' | 'ALTERNATIVE' | 'CONDITIONAL';
export interface FlowGroup {
  groupKey: string;
  type: 'GROUP' | 'SUBFLOW';
  requirement: FlowGroupRequirement;
  memberFlowNodeKeys: string[];
  conditionEvaluatorId?: string;
  parentGroupKey?: string;
}

/**
 * 草稿图聚合中的可配置节点。
 *
 * flowNodeKey 是图边引用的稳定标识，不应使用持久化行 ID 作为节点标识。
 */
export interface FlowDraftGraphExecution extends FlowExecution {
  flowNodeKey: string;
  /** 仅供同次保存中新建节点的旧客户端兼容，不作为图的稳定引用。 */
  clientRef?: string;
  /** 任务声明的交互类型（如 verification_required）。 */
  interactionType?: string;
  /** 任务 Descriptor 声明的合法 outcome 值列表。 */
  declaredOutcomes?: string[];
  /** 任务 Descriptor 声明的合法评估器标识列表。 */
  declaredEvaluatorIds?: string[];
}

/**
 * 草稿图聚合中的一条结果边。
 * targetFlowNodeKey 为空时表示该 outcome 在这里终止。
 *
 * 结果边由服务端根据任务声明的 FlowRoutingPolicy 编译；`routeDirective` 才是运行期指令，
 * 旧的 `action` 镜像列已退役，不再出现在图契约里。
 */
export interface FlowDraftGraphEdge {
  sourceFlowNodeKey: string;
  targetFlowNodeKey?: string;
  outcome: string;
  label?: string;
  sortNo?: number;
}

/**
 * 一次原子草稿图保存、校验或变更预检的任务编排快照。
 * 结果边由服务端编译，管理端不提交也不编辑边。
 */
export interface FlowDraftGraphUpdate {
  displayName?: string;
  description?: string;
  lockVersion: number;
  executions: FlowDraftGraphExecution[];
  groups?: FlowGroup[];
  /** 场景引用持久化启用后使用；当前后端只接受空数组或省略。 */
  scenarioReferences?: Array<Record<string, unknown>>;
}

/** 删除或替换节点前的影响预检结果，不会修改草稿图。 */
export interface FlowDraftMutationPreview {
  safeToPersist: boolean;
  removedFlowNodeKeys: string[];
  replacedFlowNodeKeys: string[];
  outcomeMismatchEdgeKeys: string[];
  affectedIncomingEdgeKeys: string[];
  affectedOutgoingEdgeKeys: string[];
  lostInteractionTypes?: string[];
  lostEvaluatorIds?: string[];
  systemNecessaryKeys?: string[];
  hasConditionGatewayImpact?: boolean;
  hasInteractionImpact?: boolean;
  errors: string[];
}

/** 对待提交完整草稿图的校验结果。 */
export interface FlowDraftGraphValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  mutationPreview?: FlowDraftMutationPreview;
}

export interface DraftDetail extends PlatformFlowVersion {
  executions: FlowExecution[];
  groups?: FlowGroup[];
  /** 旧详情接口返回持久化行 ID；编辑器会将其转换为 flowNodeKey 图引用。 */
  edges?: Array<{
    id?: SnowflakeId;
    sourceExecutionId?: SnowflakeId;
    targetExecutionId?: SnowflakeId;
    outcome?: string;
    label?: string;
    sortNo?: number;
  }>;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface FlowTaskOption {
  id: string;
  displayName: string;
  role: string;
  interactionTypes?: string[];
  routingSummary?: string;
}

export interface ConditionEvaluatorOption {
  id: string;
  displayName: string;
}

export function listPlatformFlows() {
  return httpClient.get<PlatformFlowGroup[]>({ url: `${BASE}/list` });
}

export function listFlowTasks(flowType: string) {
  return httpClient.get<FlowTaskOption[]>({ url: `${BASE}/tasks`, params: { flowType } });
}

export function listConditionEvaluators(flowType: string, taskId?: string) {
  return httpClient.get<ConditionEvaluatorOption[]>({
    url: `${BASE}/condition-evaluators`,
    params: { flowType, ...(taskId ? { taskId } : {}) },
  });
}

export function getVersionHistory(flowKey: string) {
  return httpClient.get<PlatformFlowVersion[]>({ url: `${BASE}/${flowKey}/versions` });
}

export function getVersionGraph(flowKey: string, version: number) {
  return httpClient.get<FlowGraph>({ url: `${BASE}/${flowKey}/versions/${version}/graph`, params: { graphContract: 2 } });
}

export function createDraft(flowType: string) {
  return httpClient.post<PlatformFlowVersion>({ url: `${BASE}/${flowType}/drafts` });
}

export function getDraft(id: SnowflakeId) {
  return httpClient.get<DraftDetail>({ url: `${BASE}/drafts/${id}` });
}

export function getDraftGraph(id: SnowflakeId) {
  return httpClient.get<FlowGraph>({ url: `${BASE}/drafts/${id}/graph`, params: { graphContract: 2 } });
}

/** 原子保存草稿元数据和任务编排；结果边由服务端重新编译。 */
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

export function validateDraft(id: SnowflakeId) {
  return httpClient.post<ValidationResult>({ url: `${BASE}/drafts/${id}/validate` });
}

export function deleteDraft(id: SnowflakeId) {
  return httpClient.delete<boolean>({ url: `${BASE}/drafts/${id}` });
}

export function publishDraft(id: SnowflakeId, lockVersion?: number) {
  return httpClient.post<PlatformFlowVersion>({ url: `${BASE}/drafts/${id}/publish`, params: { lockVersion } });
}

export function retireVersion(flowKey: string, version: number) {
  return httpClient.post<boolean>({ url: `${BASE}/${flowKey}/versions/${version}/retire` });
}
