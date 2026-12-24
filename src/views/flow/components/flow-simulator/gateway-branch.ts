import type { FlowEdgeOutcome, GatewayBranch } from './types';

/**
 * 条件网关虚拟分支标识的唯一来源。
 *
 * <p>这两个值只由 `graph-adapter` 在展示投影里生成（`virtual: true` 的边），用于把
 * 条件求值器的「满足 / 不满足」两路画出来。服务端图数据、边表与引擎 outcome 词表都不产生
 * 它们，因此不要与 `FlowOutcome`（SUCCESS/ERROR/SKIPPED/… 运行期路由键）混用，
 * 也不要写回 Flow 定义。</p>
 */
export const GATEWAY_BRANCH_MATCHED = 'MATCHED' as const;

/** 条件网关「不满足」分支标识。 */
export const GATEWAY_BRANCH_UNMATCHED = 'UNMATCHED' as const;

/** 虚拟分支的展示文案；服务端下发的 label 优先于这里。 */
export const gatewayBranchLabel: Record<GatewayBranch, string> = {
  [GATEWAY_BRANCH_MATCHED]: '满足',
  [GATEWAY_BRANCH_UNMATCHED]: '不满足',
};

/**
 * 判断渲染边 outcome 是否为条件网关虚拟分支标识。
 *
 * @param outcome 渲染图边的 outcome
 * @returns 是虚拟分支标识时为 true
 */
export function isGatewayBranch(outcome: FlowEdgeOutcome): outcome is GatewayBranch {
  return outcome === GATEWAY_BRANCH_MATCHED || outcome === GATEWAY_BRANCH_UNMATCHED;
}
