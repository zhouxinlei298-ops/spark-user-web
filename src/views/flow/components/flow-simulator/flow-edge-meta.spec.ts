import { describe, expect, it } from 'vitest';
import { edgeLabel, edgeLabelOffset } from './flow-edge-meta';
import { GATEWAY_BRANCH_MATCHED, GATEWAY_BRANCH_UNMATCHED, gatewayBranchLabel, isGatewayBranch } from './gateway-branch';
import type { FlowEdge } from './types';

const successEdge: FlowEdge = {
  id: 'success',
  sourceId: 'identity',
  targetId: 'verification',
  outcome: 'SUCCESS',
};

describe('flow edge annotations', () => {
  it('does not render redundant labels for the successful main path', () => {
    expect(edgeLabel(successEdge)).toBeUndefined();
  });

  it('keeps configured branch labels and places failure annotations on the opposite side', () => {
    const rejectedEdge: FlowEdge = { ...successEdge, outcome: 'REJECTED', label: '密码错误' };

    expect(edgeLabel(rejectedEdge)).toBe('密码错误');
    expect(edgeLabelOffset(rejectedEdge)).toBe(-18);
  });

  it('uses the persisted outcome for an unlabeled non-main branch', () => {
    expect(edgeLabel({ ...successEdge, outcome: 'ERROR' })).toBe('异常');
  });

  it('labels the conditional gateway branches from the render-only branch vocabulary', () => {
    expect(edgeLabel({ ...successEdge, outcome: GATEWAY_BRANCH_MATCHED })).toBe('满足');
    expect(edgeLabel({ ...successEdge, outcome: GATEWAY_BRANCH_UNMATCHED })).toBe('不满足');
    // 虚拟分支标识与服务端任务结果不会混淆：前者不进 FlowOutcome 词表
    expect(isGatewayBranch(GATEWAY_BRANCH_MATCHED)).toBe(true);
    expect(isGatewayBranch(GATEWAY_BRANCH_UNMATCHED)).toBe(true);
    expect(isGatewayBranch('SUCCESS')).toBe(false);
    expect(isGatewayBranch('ERROR')).toBe(false);
    expect(Object.keys(gatewayBranchLabel)).toEqual([GATEWAY_BRANCH_MATCHED, GATEWAY_BRANCH_UNMATCHED]);
  });

  it('keeps the server label above the fallback vocabulary', () => {
    expect(edgeLabel({ ...successEdge, outcome: GATEWAY_BRANCH_UNMATCHED, label: ' 服务端文案 ' })).toBe('服务端文案');
  });
});
