import type { LoginFlowGroupState } from './oauth-interaction';

/**
 * 服务端下发的执行组状态编码。
 *
 * <p>由核心引擎 {@code GroupPlanner} 判定，经交互查询响应的 {@code displayStatus} 下发；
 * 前端只做展示映射，不在浏览器端推断条件跳过或备选耗尽。</p>
 */
export type FlowGroupStatus =
  'GROUP_STARTED' | 'GROUP_COMPLETED' | 'GROUP_SKIPPED' | 'SKIPPED_CONDITION' | 'SKIPPED_ALTERNATIVE' | 'ALTERNATIVE_EXHAUSTED';

export interface FlowGroupStatusStyle {
  /** 状态主色。 */
  color: string;
  /** 状态底色。 */
  background: string;
  /** 中文展示文案。 */
  label: string;
}

/**
 * 组状态展示元数据。
 *
 * <p>这里只做「服务端状态编码 → 文案/配色」的映射。组语义（条件跳过、备选跳过、
 * 备选耗尽）由服务端核心引擎的 GroupPlanner 判定，前端不重新实现分组规划。</p>
 */
const groupStatusStyles: Record<FlowGroupStatus, FlowGroupStatusStyle> = {
  GROUP_STARTED: { color: '#0891b2', background: '#cffafe', label: '组开始' },
  GROUP_COMPLETED: { color: '#16a34a', background: '#dcfce7', label: '组完成' },
  GROUP_SKIPPED: { color: '#64748b', background: '#f1f5f9', label: '整组跳过' },
  SKIPPED_CONDITION: { color: '#7c3aed', background: '#ede9fe', label: '条件不满足跳过' },
  SKIPPED_ALTERNATIVE: { color: '#0d9488', background: '#ccfbf1', label: '备选已满足跳过' },
  ALTERNATIVE_EXHAUSTED: { color: '#dc2626', background: '#fee2e2', label: '备选全部失败' },
};

/**
 * 默认流程中面向用户的组名。
 *
 * <p>group key 是稳定技术标识；未知自定义组没有服务端展示名，保持原文，不猜测业务语义。</p>
 */
const groupDisplayTitles: Record<string, string> = {
  'secondary-verification': '附加验证',
};

/**
 * 默认流程中面向用户的执行节点名。
 *
 * <p>selectedExecutionKey 同样是技术键；未知节点保持原文。</p>
 */
const executionDisplayTitles: Record<string, string> = {
  verification: '验证步骤',
};

/**
 * 返回组状态的展示样式。
 *
 * @param status 服务端下发的组状态编码
 * @returns 命中时返回样式与文案；未知编码返回 undefined，不猜测语义
 */
export function groupStatusStyle(status?: string): FlowGroupStatusStyle | undefined {
  if (!status) return undefined;
  return groupStatusStyles[status as FlowGroupStatus];
}

/**
 * 运行期组状态的展示模型。
 *
 * <p>只承载服务端下发的字段，缺失项保持 undefined；不派生新的运行语义。</p>
 */
export interface FlowGroupRuntimeView {
  groupKey: string;
  /** 用户可见组名；未登记的组使用技术键原文。 */
  groupTitle: string;
  /** 服务端状态编码原文，便于未知编码时如实展示。 */
  statusCode: string;
  label: string;
  color?: string;
  background?: string;
  /** 当前成员（服务端选中的执行节点键）。 */
  member?: string;
  /** 当前成员的用户可见名称；未登记的节点使用技术键原文。 */
  memberTitle?: string;
  skipReason?: string;
  attemptCount?: number;
  conditionResult?: boolean;
  definitionVersion?: number;
  definitionHash?: string;
}

/**
 * 把交互查询响应中的组运行期状态翻译成展示模型。
 *
 * @param groups 服务端下发的 {@code flowGroups}
 * @returns 展示模型列表；无状态或缺少 groupKey 的条目被忽略
 */
export function flowGroupViews(groups?: LoginFlowGroupState[]): FlowGroupRuntimeView[] {
  if (!groups || groups.length === 0) return [];
  return groups.flatMap<FlowGroupRuntimeView>((group) => {
    const groupKey = group?.groupKey?.trim();
    if (!groupKey) return [];
    const statusCode = group.displayStatus?.trim() || group.status?.trim() || '';
    const style = groupStatusStyle(statusCode);
    const member = group.selectedExecutionKey?.trim() || undefined;
    return [
      {
        groupKey,
        groupTitle: groupDisplayTitles[groupKey] ?? groupKey,
        statusCode,
        label: style?.label ?? statusCode,
        color: style?.color,
        background: style?.background,
        member,
        memberTitle: member === undefined ? undefined : (executionDisplayTitles[member] ?? member),
        skipReason: group.skipReason?.trim() || undefined,
        attemptCount: group.attemptCount,
        conditionResult: group.conditionResult,
        definitionVersion: group.definitionVersion,
        definitionHash: group.definitionHash?.trim() || undefined,
      },
    ];
  });
}
