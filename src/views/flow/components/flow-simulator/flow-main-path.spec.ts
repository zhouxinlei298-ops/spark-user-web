import { describe, expect, it } from 'vitest';
import { computeMainPath } from './graph-adapter';
import type { FlowGraph } from './types';

const graph = (flowType: string): FlowGraph => ({
  flowKey: `${flowType}-default`,
  flowType,
  nodes: [
    { id: 'entry', kind: 'PROTOCOL', label: '入口', actorId: 'AUTH_SERVER' },
    { id: 'task', kind: 'TASK', label: '任务', actorId: 'AUTH_SERVER' },
    { id: 'terminal', kind: 'TERMINAL', label: '结束', actorId: 'AUTH_SERVER' },
  ],
  edges: [
    { id: 'entry-success', sourceId: 'entry', targetId: 'task', outcome: 'SUCCESS', defaultEdge: true },
    { id: 'task-success', sourceId: 'task', targetId: 'terminal', outcome: 'SUCCESS', defaultEdge: true },
  ],
});

describe('computeMainPath', () => {
  it.each(['BROWSER', 'DIRECT_GRANT', 'SOCIAL_LOGIN', 'OIDC_CLIENT_LOGIN'])('follows default SUCCESS path for %s', (flowType) => {
    const result = computeMainPath(graph(flowType));
    expect([...result.nodeIds]).toEqual(['entry', 'task', 'terminal']);
    expect([...result.edgeIds]).toEqual(['entry-success', 'task-success']);
  });

  it('prefers default edges and stops cycles', () => {
    const value = graph('BROWSER');
    value.edges.unshift({ id: 'task-loop', sourceId: 'task', targetId: 'entry', outcome: 'SUCCESS' });
    const result = computeMainPath(value);
    expect(result.nodeIds.size).toBe(3);
  });
});
