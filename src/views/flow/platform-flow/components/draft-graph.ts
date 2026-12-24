import type {
  DraftDetail,
  FlowDraftGraphEdge,
  FlowDraftGraphExecution,
  FlowDraftGraphUpdate,
  FlowExecution,
  FlowGroup,
} from '@/api/platform-flow';
import type { SnowflakeId } from '@/api/ids';

interface DraftGraphEdgeInput {
  id?: SnowflakeId;
  sourceExecutionId?: SnowflakeId;
  targetExecutionId?: SnowflakeId;
  sourceFlowNodeKey?: string;
  targetFlowNodeKey?: string;
  outcome?: string;
  label?: string;
  sortNo?: number;
}

export type DraftGraphSource = Pick<DraftDetail, 'lockVersion'> & {
  executions: FlowExecution[];
  edges?: DraftGraphEdgeInput[];
  groups?: FlowGroup[];
};

/**
 * 草稿图编辑器的纯数据适配。
 *
 * 后端的新 Graph API 只接受 flowNodeKey；这里集中处理旧详情接口仍使用
 * execution 行 ID 表示端点的兼容读取，避免组件层再次把数据库 ID 当作图引用。
 */
export interface DraftGraphState {
  executions: FlowDraftGraphExecution[];
  edges: FlowDraftGraphEdge[];
  /**
   * 服务端显式组定义（FlowGroup/SUBFLOW）。
   *
   * 组结构与成员顺序属于流程定义，编辑器只做原样回填与提交；条件挂在组级，
   * 由核心引擎的 GroupPlanner 执行并持久化组状态，浏览器端不实现规划器。
   */
  groups: FlowGroup[];
}

/**
 * 编辑画布的纯渲染投影。位置从图结构推导而来，而不是保存到草稿定义中；
 * 因此画布不会引入第二套需要版本控制的图数据。
 */
export interface DraftCanvasNode {
  id: string;
  label: string;
  x: number;
  y: number;
  systemRequired: boolean;
}

export interface DraftCanvasEdge {
  id: string;
  sourceFlowNodeKey: string;
  targetFlowNodeKey: string;
  label: string;
}

export interface DraftCanvasCells {
  nodes: DraftCanvasNode[];
  edges: DraftCanvasEdge[];
  diagnostics: string[];
}

let clientKeySequence = 0;
const CANVAS_RANK_GAP = 320;

export function newFlowNodeKey(): string {
  clientKeySequence += 1;
  return `client-${Date.now().toString(36)}-${clientKeySequence}`;
}

export function toDraftGraphState(draft: DraftGraphSource): DraftGraphState {
  const executions = (draft.executions || []).map((execution) => ({
    ...execution,
    flowNodeKey: execution.flowNodeKey || (execution.id == null ? newFlowNodeKey() : `legacy-${execution.id}`),
  }));
  const keyById = new Map<SnowflakeId, string>();
  executions.forEach((execution) => {
    if (execution.id != null) keyById.set(execution.id, execution.flowNodeKey);
  });
  const edges = (draft.edges || []).map((edge) => ({
    sourceFlowNodeKey: edge.sourceFlowNodeKey || (edge.sourceExecutionId == null ? '' : keyById.get(edge.sourceExecutionId) || ''),
    targetFlowNodeKey: edge.targetFlowNodeKey || (edge.targetExecutionId == null ? undefined : keyById.get(edge.targetExecutionId)),
    outcome: edge.outcome || '',
    label: edge.label,
    sortNo: edge.sortNo,
  }));
  const groups = (draft.groups || []).map((group) => ({
    ...group,
    memberFlowNodeKeys: [...(group.memberFlowNodeKeys || [])],
  }));
  return { executions, edges, groups };
}

export function toDraftGraphUpdate(
  draft: DraftGraphSource,
  state: DraftGraphState,
  displayName: string,
  description: string,
): FlowDraftGraphUpdate {
  return {
    displayName,
    description,
    lockVersion: draft.lockVersion,
    executions: state.executions.map((execution) => ({ ...execution })),
    groups: state.groups.map((group) => ({
      ...group,
      memberFlowNodeKeys: [...group.memberFlowNodeKeys],
    })),
  };
}

/**
 * 删除节点只移除节点本身，保留其关联边供用户明确删除、终止或重映射。
 * 这正是服务端预检能报告真实影响、且不会偷偷自动重连的前端保障。
 */
export function removeDraftGraphExecution(state: DraftGraphState, flowNodeKey: string): DraftGraphState {
  return {
    executions: state.executions.filter((execution) => execution.flowNodeKey !== flowNodeKey),
    edges: state.edges.map((edge) => ({ ...edge })),
    // 组成员关系保持原样：删除节点后由服务端报告缺失成员诊断，
    // 而不是在前端静默改写组定义。
    groups: state.groups.map((group) => ({
      ...group,
      memberFlowNodeKeys: [...group.memberFlowNodeKeys],
    })),
  };
}

/**
 * 返回可加入指定组的执行键。
 *
 * <p>同一个执行键只能属于一个组：已被其它组占用的节点不再出现在候选中，
 * 避免同节点跨组导致引擎侧校验失败。</p>
 *
 * @param state 草稿图状态
 * @param groupKey 目标组键
 * @returns 可加入该组的执行键列表，保持执行节点顺序
 */
export function selectableGroupMembers(state: DraftGraphState, groupKey: string): string[] {
  const group = state.groups.find((candidate) => candidate.groupKey === groupKey);
  const current = new Set(group?.memberFlowNodeKeys || []);
  return state.executions
    .map((execution) => execution.flowNodeKey)
    .filter((flowNodeKey) => !current.has(flowNodeKey))
    .filter((flowNodeKey) => {
      const owner = state.groups.find((candidate) => (candidate.memberFlowNodeKeys || []).includes(flowNodeKey));
      return !owner || owner.groupKey === groupKey;
    });
}

/**
 * 向组追加成员并保持追加顺序。
 *
 * @param members 现有成员
 * @param flowNodeKey 待追加执行键
 * @returns 新成员列表；重复或空值返回原列表副本
 */
export function appendGroupMember(members: string[], flowNodeKey: string): string[] {
  const current = [...(members || [])];
  if (!flowNodeKey || current.includes(flowNodeKey)) {
    return current;
  }
  current.push(flowNodeKey);
  return current;
}

/**
 * 移除组内指定下标的成员。
 *
 * @param members 现有成员
 * @param index 待移除下标
 * @returns 新成员列表
 */
export function removeGroupMemberAt(members: string[], index: number): string[] {
  return (members || []).filter((_, current) => current !== index);
}

/**
 * 调整组内成员顺序（顺序即执行顺序）。
 *
 * @param members 现有成员
 * @param index 待移动下标
 * @param offset 偏移量，-1 前移、1 后移
 * @returns 新成员列表；越界时返回原列表副本
 */
export function moveGroupMemberBy(members: string[], index: number, offset: number): string[] {
  const current = [...(members || [])];
  const target = index + offset;
  if (index < 0 || index >= current.length || target < 0 || target >= current.length) {
    return current;
  }
  const [moved] = current.splice(index, 1);
  current.splice(target, 0, moved);
  return current;
}

/**
 * 将草稿图布局为稳定的从左到右拓扑。孤立节点仍会渲染，悬空边则保留在数据中并
 * 以诊断呈现，避免画布为了显示完整而悄悄删除用户尚未处理的边。
 */
export function toDraftCanvasCells(state: DraftGraphState): DraftCanvasCells {
  const flowNodeKeys = new Set(state.executions.map((execution) => execution.flowNodeKey));
  const rankByKey = new Map(state.executions.map((execution) => [execution.flowNodeKey, 0]));
  const diagnostics: string[] = [];

  for (let pass = 0; pass < state.executions.length; pass += 1) {
    let changed = false;
    state.edges.forEach((edge) => {
      if (!edge.targetFlowNodeKey) return;
      const sourceRank = rankByKey.get(edge.sourceFlowNodeKey);
      const targetRank = rankByKey.get(edge.targetFlowNodeKey);
      if (sourceRank === undefined || targetRank === undefined) return;
      if (targetRank < sourceRank + 1) {
        rankByKey.set(edge.targetFlowNodeKey, sourceRank + 1);
        changed = true;
      }
    });
    if (!changed) break;
  }

  const nodesByRank = new Map<number, DraftGraphState['executions']>();
  state.executions.forEach((execution) => {
    const rank = rankByKey.get(execution.flowNodeKey) || 0;
    const siblings = nodesByRank.get(rank) || [];
    siblings.push(execution);
    nodesByRank.set(rank, siblings);
  });
  const nodes = state.executions.map((execution) => {
    const rank = rankByKey.get(execution.flowNodeKey) || 0;
    const siblings = nodesByRank.get(rank) || [];
    const siblingIndex = siblings.findIndex((candidate) => candidate.flowNodeKey === execution.flowNodeKey);
    return {
      id: execution.flowNodeKey,
      label: execution.taskDisplayName || execution.taskId || '未选择任务',
      x: 48 + rank * CANVAS_RANK_GAP,
      y: 42 + siblingIndex * 110,
      systemRequired: !!execution.systemRequired,
    };
  });
  const edges: DraftCanvasEdge[] = [];
  state.edges.forEach((edge, index) => {
    if (!flowNodeKeys.has(edge.sourceFlowNodeKey)) {
      diagnostics.push(`边 ${edge.outcome || index + 1} 的源节点 ${edge.sourceFlowNodeKey || '（未选择）'} 不存在`);
      return;
    }
    if (!edge.targetFlowNodeKey) return;
    if (!flowNodeKeys.has(edge.targetFlowNodeKey)) {
      diagnostics.push(`边 ${edge.outcome || index + 1} 的目标节点 ${edge.targetFlowNodeKey} 不存在`);
      return;
    }
    edges.push({
      id: `draft-edge-${index}`,
      sourceFlowNodeKey: edge.sourceFlowNodeKey,
      targetFlowNodeKey: edge.targetFlowNodeKey,
      label: edge.label || edge.outcome || '未命名 outcome',
    });
  });
  return { nodes, edges, diagnostics };
}

/** 画布连线不创建重复的同源、同结果、同目标边。 */
export function hasDraftGraphEdge(
  state: DraftGraphState,
  sourceFlowNodeKey: string,
  targetFlowNodeKey: string,
  outcome = 'SUCCESS',
): boolean {
  return state.edges.some(
    (edge) =>
      edge.sourceFlowNodeKey === sourceFlowNodeKey &&
      edge.targetFlowNodeKey === targetFlowNodeKey &&
      (edge.outcome || 'SUCCESS') === outcome,
  );
}
