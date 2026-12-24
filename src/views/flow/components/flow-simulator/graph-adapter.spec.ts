import { describe, expect, it } from 'vitest';
import {
  computeMainPath,
  FLOW_LANE_HEIGHT,
  FLOW_LANE_TOP,
  pruneUnconnectedVirtualNodes,
  toRenderableFlowGraph,
  toX6Cells,
  validateGraph,
} from './graph-adapter';
import type { FlowGraph } from './types';
import { edgeLabel } from './flow-edge-meta';
import { GATEWAY_BRANCH_MATCHED, GATEWAY_BRANCH_UNMATCHED } from './gateway-branch';

const graph: FlowGraph = {
  flowKey: 'browser-default',
  flowType: 'BROWSER',
  nodes: [
    {
      id: 'password',
      kind: 'TASK',
      label: '校验密码',
      actorId: 'AUTH_SERVER',
      conditionEvaluatorId: 'password-enabled',
      requirement: 'REQUIRED',
    },
    {
      id: 'login-error',
      kind: 'BROWSER_PAGE',
      label: '密码错误页',
      actorId: 'USER_AGENT',
    },
  ],
  edges: [
    {
      id: 'password-rejected',
      sourceId: 'password',
      targetId: 'login-error',
      outcome: 'REJECTED',
      label: '密码错误',
    },
  ],
};

describe('flow graph adapter', () => {
  it('projects server-defined groups as virtual nodes so group events stay resolvable', () => {
    const withGroups: FlowGraph = {
      ...graph,
      groups: [
        {
          groupKey: 'second-factor',
          type: 'GROUP',
          requirement: 'ALTERNATIVE',
          memberFlowNodeKeys: ['otp', 'sms'],
        },
      ],
    };

    const renderable = toRenderableFlowGraph(withGroups);

    expect(renderable.nodes).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'group:second-factor', kind: 'GROUP', virtual: true })]),
    );
    // 原始节点保持不变，组节点只是承载服务端组事件的展示锚点
    expect(renderable.nodes.filter((node) => node.id.indexOf('group:') === 0)).toHaveLength(1);
    expect(renderable.groups).toEqual(withGroups.groups);
  });

  it('maps business nodes and result edges to stable X6 cell ports', () => {
    const cells = toX6Cells(graph);

    expect(cells.nodes[0]).toMatchObject({
      id: 'password',
      data: {
        conditionEvaluatorId: 'password-enabled',
        label: '校验密码',
      },
    });
    expect(cells.edges[0]).toMatchObject({
      id: 'password-rejected',
      source: { cell: 'password', port: 'out', connectionPoint: 'anchor' },
      target: { cell: 'login-error', port: 'in', connectionPoint: 'anchor' },
      data: { outcome: 'REJECTED' },
    });
  });

  it('accepts a graph whose every edge references an existing node', () => {
    expect(validateGraph(graph)).toEqual([]);
  });

  it('reports and omits an edge whose target node does not exist', () => {
    const invalidGraph: FlowGraph = {
      ...graph,
      edges: [{ ...graph.edges[0], targetId: 'missing-page' }],
    };

    expect(validateGraph(invalidGraph)).toContain('边 password-rejected 的目标节点 missing-page 不存在');
    expect(toX6Cells(invalidGraph).edges).toEqual([]);
  });

  it('projects a conditional task into a gateway with matched and unmatched paths', () => {
    const conditionalGraph: FlowGraph = {
      ...graph,
      nodes: [
        { id: 'identity', kind: 'TASK', label: '身份校验', actorId: 'AUTH_SERVER' },
        {
          id: 'verification',
          kind: 'TASK',
          label: '多因素认证',
          actorId: 'USER_AGENT',
          requirement: 'CONDITIONAL',
          conditionEvaluatorId: 'verification-required-condition',
        },
        { id: 'complete', kind: 'TERMINAL', label: '认证完成', actorId: 'AUTH_SERVER' },
      ],
      edges: [
        { id: 'identity-success', sourceId: 'identity', targetId: 'verification', outcome: 'SUCCESS' },
        { id: 'verification-success', sourceId: 'verification', targetId: 'complete', outcome: 'SUCCESS' },
      ],
    };

    const rendered = toRenderableFlowGraph(conditionalGraph);

    expect(rendered.nodes).toContainEqual(
      expect.objectContaining({ id: 'condition-verification', kind: 'CONDITION_GATEWAY', actorId: 'AUTH_SERVER', virtual: true }),
    );
    expect(rendered.edges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'identity-success', targetId: 'condition-verification' }),
        expect.objectContaining({ id: 'condition-verification-matched', targetId: 'verification', outcome: GATEWAY_BRANCH_MATCHED }),
        expect.objectContaining({
          id: 'condition-verification-unmatched-verification-success',
          targetId: 'complete',
          outcome: GATEWAY_BRANCH_UNMATCHED,
        }),
      ]),
    );
    expect(conditionalGraph.edges[0].targetId).toBe('verification');
    expect(validateGraph(rendered)).toEqual([]);
  });

  it('renders the conditional gateway projection, keeping the matched branch on the main path', () => {
    const conditionalGraph: FlowGraph = {
      ...graph,
      nodes: [
        { id: 'identity', kind: 'TASK', label: '身份校验', actorId: 'AUTH_SERVER' },
        { id: 'start', kind: 'TERMINAL', label: '开始', actorId: 'AUTH_SERVER' },
        {
          id: 'verification',
          kind: 'TASK',
          label: '多因素认证',
          actorId: 'AUTH_SERVER',
          requirement: 'CONDITIONAL',
          conditionEvaluatorId: 'verification-required-condition',
        },
        { id: 'complete', kind: 'TERMINAL', label: '认证完成', actorId: 'AUTH_SERVER' },
      ],
      edges: [
        { id: 'start-success', sourceId: 'start', targetId: 'identity', outcome: 'SUCCESS', defaultEdge: true },
        { id: 'identity-success', sourceId: 'identity', targetId: 'verification', outcome: 'SUCCESS', defaultEdge: true },
        { id: 'verification-success', sourceId: 'verification', targetId: 'complete', outcome: 'SUCCESS', defaultEdge: true },
      ],
    };

    const rendered = pruneUnconnectedVirtualNodes(toRenderableFlowGraph(conditionalGraph));
    const paths = computeMainPath(rendered);
    const cells = toX6Cells(rendered, ['AUTH_SERVER']);
    const gateway = rendered.nodes.find((node) => node.id === 'condition-verification');

    // 网关与两条虚拟分支都进入画布
    expect(gateway).toEqual(expect.objectContaining({ kind: 'CONDITION_GATEWAY', virtual: true }));
    expect(cells.nodes.map((cell) => cell.id)).toContain('condition-verification');
    const gatewayCell = cells.nodes.find((cell) => cell.id === 'condition-verification');
    // 网关是窄菱形：列内居中，宽度明显小于任务卡片
    expect(gatewayCell?.shape).toBe('polygon');
    expect(gatewayCell?.width).toBeLessThan(120);
    expect(cells.edges.map((cell) => cell.id)).toEqual(
      expect.arrayContaining(['condition-verification-matched', 'condition-verification-unmatched-verification-success']),
    );
    // 虚拟边不带 label，展示文案由 outcome 词表派生
    expect(rendered.edges.find((edge) => edge.outcome === GATEWAY_BRANCH_MATCHED)?.label).toBeUndefined();
    expect(rendered.edges.find((edge) => edge.outcome === GATEWAY_BRANCH_UNMATCHED)?.label).toBeUndefined();
    expect(edgeLabel({ id: 'gateway-matched', sourceId: 'gateway', targetId: 'verification', outcome: GATEWAY_BRANCH_MATCHED })).toBe(
      '满足',
    );
    expect(edgeLabel({ id: 'gateway-unmatched', sourceId: 'gateway', targetId: 'complete', outcome: GATEWAY_BRANCH_UNMATCHED })).toBe(
      '不满足',
    );
    // 满足分支留在主路径上，不满足分支不进主路径
    expect(paths.nodeIds.has('verification')).toBe(true);
    expect(paths.edgeIds.has('condition-verification-matched')).toBe(true);
    expect(paths.edgeIds.has('condition-verification-unmatched-verification-success')).toBe(false);
    // 改写目标后的真实入边仍属主路径，避免高亮丢失
    expect(paths.edgeIds.has('identity-success')).toBe(true);
  });

  it('keeps aligned same-lane result edges inside the lane instead of detouring below the whole diagram', () => {
    const alignedError: FlowGraph = {
      ...graph,
      nodes: [
        { id: 'start', kind: 'TERMINAL', label: '开始', actorId: 'AUTH_SERVER' },
        { id: 'identity', kind: 'TASK', label: '身份校验', actorId: 'AUTH_SERVER' },
        { id: 'failed', kind: 'TERMINAL', label: '结束', actorId: 'AUTH_SERVER' },
      ],
      edges: [
        { id: 'start-success', sourceId: 'start', targetId: 'identity', outcome: 'SUCCESS', defaultEdge: true },
        { id: 'identity-error', sourceId: 'identity', targetId: 'failed', outcome: 'ERROR' },
      ],
    };

    const cells = toX6Cells(alignedError, ['AUTH_SERVER']);
    const errorEdge = cells.edges.find((edge) => edge.id === 'identity-error');
    const laneBottom = FLOW_LANE_TOP + FLOW_LANE_HEIGHT;

    expect(errorEdge?.vertices?.length).toBe(4);
    expect(errorEdge?.vertices?.every((vertex) => vertex.y <= laneBottom)).toBe(true);
  });

  it('drops unconnected virtual nodes while keeping every real node', () => {
    const withGroups: FlowGraph = {
      ...graph,
      groups: [{ groupKey: 'second-factor', type: 'GROUP', requirement: 'ALTERNATIVE', memberFlowNodeKeys: ['otp'] }],
    };

    const projected = toRenderableFlowGraph(withGroups);
    const pruned = pruneUnconnectedVirtualNodes(projected);

    expect(projected.nodes.some((node) => node.id === 'group:second-factor')).toBe(true);
    expect(pruned.nodes.some((node) => node.id === 'group:second-factor')).toBe(false);
    expect(pruned.nodes.map((node) => node.id)).toEqual(projected.nodes.filter((node) => !node.virtual).map((node) => node.id));
  });

  it('plans conditional branches on explicit, separate routes instead of leaving X6 to reroute them', () => {
    const rendered = toRenderableFlowGraph({
      ...graph,
      nodes: [
        { id: 'identity', kind: 'TASK', label: '身份校验', actorId: 'AUTH_SERVER' },
        {
          id: 'verification',
          kind: 'TASK',
          label: '多因素认证',
          actorId: 'USER_AGENT',
          requirement: 'CONDITIONAL',
          conditionEvaluatorId: 'verification-required-condition',
        },
        { id: 'complete', kind: 'TERMINAL', label: '认证完成', actorId: 'AUTH_SERVER' },
      ],
      edges: [
        { id: 'identity-success', sourceId: 'identity', targetId: 'verification', outcome: 'SUCCESS' },
        { id: 'verification-success', sourceId: 'verification', targetId: 'complete', outcome: 'SUCCESS' },
      ],
    });

    const cells = toX6Cells(rendered, ['USER_AGENT', 'AUTH_SERVER']);
    const matched = cells.edges.find((edge) => edge.id === 'condition-verification-matched');
    const skipped = cells.edges.find((edge) => edge.id === 'condition-verification-unmatched-verification-success');

    expect(matched?.vertices).toHaveLength(2);
    expect(skipped?.vertices).toHaveLength(4);
    expect(skipped?.vertices?.[1].y).toBeLessThan(18);
  });

  it('uses a direct orthogonal route for a scenario path across swimlanes', () => {
    const cells = toX6Cells(
      {
        ...graph,
        edges: [{ ...graph.edges[0], outcome: GATEWAY_BRANCH_UNMATCHED }],
      },
      ['AUTH_SERVER', 'USER_AGENT'],
      true,
    );

    expect(cells.edges[0].vertices).toHaveLength(2);
    expect(cells.edges[0].vertices?.[0].y).toBeGreaterThan(FLOW_LANE_TOP);
  });
});
