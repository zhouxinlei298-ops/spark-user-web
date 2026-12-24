import { describe, expect, it } from 'vitest';
import {
  appendGroupMember,
  hasDraftGraphEdge,
  moveGroupMemberBy,
  removeDraftGraphExecution,
  removeGroupMemberAt,
  selectableGroupMembers,
  toDraftCanvasCells,
  toDraftGraphState,
  toDraftGraphUpdate,
} from './draft-graph';

describe('draft graph adapter', () => {
  it('converts legacy detail edge IDs to stable flowNodeKey references', () => {
    const draft = {
      id: 1,
      lockVersion: 3,
      executions: [
        { id: 10, flowNodeKey: 'identity', taskId: 'identity', requirement: 'REQUIRED' },
        { id: 20, flowNodeKey: 'verification', taskId: 'verification', requirement: 'REQUIRED' },
      ],
      edges: [{ sourceExecutionId: 10, targetExecutionId: 20, outcome: 'VERIFIED' }],
    } as any;

    const state = toDraftGraphState(draft);
    // Edges are converted from legacy execution IDs to flowNodeKey references in state.
    expect(state.edges).toEqual([
      expect.objectContaining({ sourceFlowNodeKey: 'identity', targetFlowNodeKey: 'verification', outcome: 'VERIFIED' }),
    ]);
    // The update payload no longer includes edges — they are server-compiled.
    const update = toDraftGraphUpdate(draft, state, '登录', '');
    expect(update.executions).toHaveLength(2);
    expect(!('edges' in update)).toBe(true);
  });

  it('preserves tenant graph edges that already use stable flowNodeKeys', () => {
    const state = toDraftGraphState({
      lockVersion: 1,
      executions: [
        { flowNodeKey: 'identity', taskId: 'identity', requirement: 'REQUIRED' },
        { flowNodeKey: 'verification', taskId: 'verification', requirement: 'REQUIRED' },
      ],
      edges: [{ sourceFlowNodeKey: 'identity', targetFlowNodeKey: 'verification', outcome: 'VERIFIED' }],
    });

    expect(state.edges).toEqual([
      expect.objectContaining({ sourceFlowNodeKey: 'identity', targetFlowNodeKey: 'verification', outcome: 'VERIFIED' }),
    ]);
  });

  it('never auto-reconnects edges when a node is removed', () => {
    const state = {
      executions: [
        { flowNodeKey: 'a', taskId: 'a', requirement: 'REQUIRED' },
        { flowNodeKey: 'b', taskId: 'b', requirement: 'REQUIRED' },
        { flowNodeKey: 'c', taskId: 'c', requirement: 'REQUIRED' },
      ],
      edges: [
        { sourceFlowNodeKey: 'a', targetFlowNodeKey: 'b', outcome: 'SUCCESS' },
        { sourceFlowNodeKey: 'b', targetFlowNodeKey: 'c', outcome: 'SUCCESS' },
      ],
      groups: [],
    };

    const changed = removeDraftGraphExecution(state, 'b');
    expect(changed.executions.map((execution) => execution.flowNodeKey)).toEqual(['a', 'c']);
    expect(changed.edges).toHaveLength(2);
    expect(changed.edges[0]).toMatchObject({ sourceFlowNodeKey: 'a', targetFlowNodeKey: 'b' });
  });

  it('projects the same graph state onto a stable canvas without hiding dangling edges from validation', () => {
    const state = {
      executions: [
        { flowNodeKey: 'password', taskId: 'password', requirement: 'REQUIRED' },
        { flowNodeKey: 'verification', taskId: 'verification', requirement: 'REQUIRED', systemRequired: true },
      ],
      edges: [
        { sourceFlowNodeKey: 'password', targetFlowNodeKey: 'verification', outcome: 'VERIFIED' },
        { sourceFlowNodeKey: 'verification', targetFlowNodeKey: 'removed', outcome: 'REJECTED' },
      ],
      groups: [],
    };

    const canvas = toDraftCanvasCells(state);
    expect(canvas.nodes).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'verification', systemRequired: true, x: 368 })]));
    expect(canvas.edges).toEqual([
      expect.objectContaining({ sourceFlowNodeKey: 'password', targetFlowNodeKey: 'verification', label: 'VERIFIED' }),
    ]);
    expect(canvas.diagnostics).toContain('边 REJECTED 的目标节点 removed 不存在');
  });

  it('rejects a duplicate edge created from the canvas', () => {
    const state = {
      executions: [],
      edges: [{ sourceFlowNodeKey: 'password', targetFlowNodeKey: 'verification', outcome: 'SUCCESS' }],
      groups: [],
    };

    expect(hasDraftGraphEdge(state, 'password', 'verification')).toBe(true);
    expect(hasDraftGraphEdge(state, 'password', 'verification', 'REJECTED')).toBe(false);
  });

  it('round-trips explicit groups without dropping member order', () => {
    const draft = {
      lockVersion: 4,
      executions: [
        { flowNodeKey: 'otp', taskId: 'verification', requirement: 'ALTERNATIVE' },
        { flowNodeKey: 'sms', taskId: 'verification', requirement: 'ALTERNATIVE' },
      ],
      edges: [],
      groups: [
        {
          groupKey: 'second-factor',
          type: 'GROUP' as const,
          requirement: 'ALTERNATIVE' as const,
          memberFlowNodeKeys: ['otp', 'sms'],
        },
      ],
    } as any;

    const state = toDraftGraphState(draft);
    expect(state.groups).toEqual([expect.objectContaining({ groupKey: 'second-factor', memberFlowNodeKeys: ['otp', 'sms'] })]);

    const update = toDraftGraphUpdate(draft, state, '登录', '');
    expect(update.groups).toEqual([expect.objectContaining({ groupKey: 'second-factor', memberFlowNodeKeys: ['otp', 'sms'] })]);
  });

  it('keeps group memberships when a node is removed so the server can diagnose it', () => {
    const state = {
      executions: [
        { flowNodeKey: 'otp', taskId: 'verification', requirement: 'ALTERNATIVE' },
        { flowNodeKey: 'sms', taskId: 'verification', requirement: 'ALTERNATIVE' },
      ],
      edges: [],
      groups: [
        {
          groupKey: 'second-factor',
          type: 'GROUP' as const,
          requirement: 'ALTERNATIVE' as const,
          memberFlowNodeKeys: ['otp', 'sms'],
        },
      ],
    };

    const changed = removeDraftGraphExecution(state, 'sms');

    expect(changed.executions.map((execution) => execution.flowNodeKey)).toEqual(['otp']);
    expect(changed.groups[0].memberFlowNodeKeys).toEqual(['otp', 'sms']);
  });

  it('keeps a node inside a single group when selecting candidates', () => {
    const state = {
      executions: [
        { flowNodeKey: 'otp', taskId: 'verification', requirement: 'ALTERNATIVE' },
        { flowNodeKey: 'sms', taskId: 'verification', requirement: 'ALTERNATIVE' },
        { flowNodeKey: 'webauthn', taskId: 'verification', requirement: 'ALTERNATIVE' },
      ],
      edges: [],
      groups: [
        {
          groupKey: 'first-group',
          type: 'GROUP' as const,
          requirement: 'ALTERNATIVE' as const,
          memberFlowNodeKeys: ['otp'],
        },
        {
          groupKey: 'second-group',
          type: 'GROUP' as const,
          requirement: 'ALTERNATIVE' as const,
          memberFlowNodeKeys: ['sms'],
        },
      ],
    };

    // otp 已被本组占用（不重复出现），sms 属于其它组（不可选），webauthn 可选
    expect(selectableGroupMembers(state, 'first-group')).toEqual(['webauthn']);
  });

  it('appends, removes and reorders group members as the execution order', () => {
    expect(appendGroupMember(['otp'], 'sms')).toEqual(['otp', 'sms']);
    expect(appendGroupMember(['otp'], 'otp')).toEqual(['otp']);
    expect(appendGroupMember([], '')).toEqual([]);

    expect(removeGroupMemberAt(['otp', 'sms', 'webauthn'], 1)).toEqual(['otp', 'webauthn']);

    // 成员顺序即执行顺序，向前/向后移动必须生效且越界保持不变
    expect(moveGroupMemberBy(['otp', 'sms'], 1, -1)).toEqual(['sms', 'otp']);
    expect(moveGroupMemberBy(['otp', 'sms'], 0, 1)).toEqual(['sms', 'otp']);
    expect(moveGroupMemberBy(['otp', 'sms'], 0, -1)).toEqual(['otp', 'sms']);
    expect(moveGroupMemberBy(['otp', 'sms'], 1, 1)).toEqual(['otp', 'sms']);
  });
});
