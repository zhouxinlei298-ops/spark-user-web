import { GATEWAY_BRANCH_UNMATCHED, gatewayBranchLabel, isGatewayBranch } from './gateway-branch';
import type { FlowEdge, FlowOutcome } from './types';

/**
 * 服务端真实任务结果的展示兜底文案。
 *
 * <p>服务端下发的 label 优先；业务任务声明的自有 outcome 未在此登记时直接展示原值。
 * 条件网关的「满足 / 不满足」属于渲染虚拟分支，文案统一由 gateway-branch 提供。</p>
 */
const outcomeLabel: Partial<Record<FlowOutcome, string>> = {
  SUCCESS: '成功',
  REJECTED: '拒绝',
  ERROR: '异常',
  SKIPPED: '跳过',
};

/** 只依据 outcome/服务端 label 展示静态图标签，运行期 action 不进入图契约。 */
export function edgeLabel(edge: FlowEdge): string | undefined {
  if (edge.label?.trim()) return edge.label.trim();
  const { outcome } = edge;
  if (isGatewayBranch(outcome)) return gatewayBranchLabel[outcome];
  if (outcome === 'SUCCESS') return undefined;
  return outcomeLabel[outcome] || outcome;
}

export function edgeLabelOffset(edge: FlowEdge): number {
  const { outcome } = edge;
  if (outcome === 'REJECTED' || outcome === 'ERROR' || outcome === GATEWAY_BRANCH_UNMATCHED) return -18;
  return 18;
}
