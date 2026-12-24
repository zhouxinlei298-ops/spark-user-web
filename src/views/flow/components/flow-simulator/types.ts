/** 后端开放节点类别；未知值使用前端默认矩形样式。 */
export type FlowNodeKind = string;

/** actorId 是由 iam-flow FlowActorId 枚举定义的稳定契约。 */
export type FlowActor =
  | 'USER_AGENT'
  | 'AUTH_SERVER'
  | 'OAUTH_PROVIDER'
  | 'SOCIAL_PROVIDER'
  | 'CLIENT'
  | 'RESOURCE_SERVER'
  | 'EXTERNAL_PROVIDER'
  | 'OIDC_PROVIDER';

export type FlowRequirement = 'REQUIRED' | 'CONDITIONAL' | 'ALTERNATIVE' | 'OPTIONAL';

/**
 * 服务端真实任务结果（iam-flow 的 FlowOutcome 常量与任务 FlowTaskDescriptor 声明的业务结果）。
 *
 * <p>这是**运行期路由键**而非展示词表：引擎按任务返回的 outcome 选择下一条边，
 * 缺少对应边会在运行期报 flow_transition_not_found。业务任务还可声明自有结果
 * （例如 DENIED），未登记的取值在展示层直接回退为原始文本。</p>
 */
export type FlowOutcome = 'SUCCESS' | 'REJECTED' | 'ERROR' | 'SKIPPED';

/**
 * 条件网关在展示投影里补出的分支标识（满足 / 不满足）。
 *
 * <p>它**只存在于前端渲染层**：服务端图数据、边表与引擎词表都不会出现这两个值，
 * 不得回写为 Flow 定义，也不得当作任务结果使用。取值与文案见 gateway-branch.ts。</p>
 */
export type GatewayBranch = 'MATCHED' | 'UNMATCHED';

/** 渲染图边的 outcome：服务端真实结果 + 前端条件网关虚拟分支标识。 */
export type FlowEdgeOutcome = FlowOutcome | GatewayBranch;

export interface FlowNode {
  id: string;
  kind: FlowNodeKind;
  label: string;
  /** 后端稳定泳道标识，严格对应 iam-flow FlowActorId。 */
  actorId: FlowActor;
  taskId?: string;
  conditionEvaluatorId?: string;
  requirement?: FlowRequirement;
  /** 只存在于前端渲染投影，不能回写为 Flow 定义。 */
  virtual?: boolean;
}

export interface FlowEdge {
  id: string;
  sourceId: string;
  targetId: string;
  outcome: FlowEdgeOutcome;
  defaultEdge?: boolean;
  label?: string;
  /** 只存在于前端渲染投影，不能回写为 Flow 定义。 */
  virtual?: boolean;
}

export interface FlowGraph {
  flowKey: string;
  flowType: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  version?: number;
  status?: string;
  source?: string;
  valid?: boolean;
  diagnostics?: string[];
  /**
   * 显式组定义（FlowGroup/SUBFLOW），由服务端下发；无组时为空或缺省。
   *
   * <p>组级条件只评估一次，组状态由核心引擎的 GroupPlanner 计算并持久化；
   * 前端只做展示，不在浏览器端推导运行结果。</p>
   */
  groups?: Array<{
    groupKey: string;
    type: 'GROUP' | 'SUBFLOW';
    requirement: 'REQUIRED' | 'ALTERNATIVE' | 'CONDITIONAL';
    conditionEvaluatorId?: string;
    parentGroupKey?: string;
    memberFlowNodeKeys: string[];
  }>;
}

export interface X6PortReference {
  cell: string;
  port: 'in' | 'out';
  connectionPoint: 'anchor';
}

export interface X6NodeCell {
  id: string;
  shape: 'rect' | 'polygon' | 'circle';
  x: number;
  y: number;
  width: number;
  height: number;
  data: FlowNode;
  ports: {
    groups: {
      in: { position: 'left' };
      out: { position: 'right' };
    };
    items: Array<{ id: 'in' | 'out'; group: 'in' | 'out' }>;
  };
}

export interface X6EdgeCell {
  id: string;
  shape: 'edge';
  source: X6PortReference;
  target: X6PortReference;
  /** 布局层为每条边分配的专属拐点；X6 只负责按此路径渲染，不再自动改线。 */
  vertices?: Array<{ x: number; y: number }>;
  data: FlowEdge;
}

export interface X6Cells {
  nodes: X6NodeCell[];
  edges: X6EdgeCell[];
  diagnostics: string[];
}
