import { describe, expect, it } from 'vitest';
import type { ProtectionTask } from '@/api/data-protection';
import {
  isProtectionTaskActive,
  isProtectionTaskCancellable,
  isProtectionTaskTerminal,
  resolveProtectionSwitchTarget,
} from './protection-status';

const task = (overrides: Partial<ProtectionTask>): ProtectionTask =>
  ({
    taskId: 'task-1',
    operationType: 'ENCRYPT',
    operationDescription: '加密',
    scopeType: 'TENANT',
    scopeId: 'tenant-a',
    status: 'RUNNING',
    statusDescription: '执行中',
    totalCount: 0,
    successCount: 0,
    failureCount: 0,
    isolationCount: 0,
    version: 0,
    fields: [],
    ...overrides,
  }) as ProtectionTask;

describe('protection task status helpers', () => {
  it('treats only server terminal statuses as inactive', () => {
    expect(isProtectionTaskActive('RUNNING')).toBe(true);
    expect(isProtectionTaskActive('READY_TO_SWITCH')).toBe(true);
    expect(isProtectionTaskActive('COMPLETED')).toBe(false);
    expect(isProtectionTaskTerminal('ROLLBACK_REQUIRED')).toBe(true);
  });

  it('allows cancellation only for lifecycle statuses accepted by the backend', () => {
    expect(isProtectionTaskCancellable('PENDING')).toBe(true);
    expect(isProtectionTaskCancellable('RUNNING')).toBe(true);
    expect(isProtectionTaskCancellable('PAUSED')).toBe(true);
    expect(isProtectionTaskCancellable('VERIFYING')).toBe(false);
    expect(isProtectionTaskCancellable('READY_TO_SWITCH')).toBe(false);
  });

  it('derives switch direction only from a ready task', () => {
    expect(resolveProtectionSwitchTarget(task({ status: 'RUNNING' }))).toBeUndefined();
    expect(resolveProtectionSwitchTarget(task({ status: 'READY_TO_SWITCH', operationType: 'ENCRYPT' }))).toEqual({
      runtimeMode: 'PROTECTED',
      featureStatus: 'ENABLED',
      operationType: 'SWITCH_PROTECTED',
    });
    expect(resolveProtectionSwitchTarget(task({ status: 'READY_TO_SWITCH', operationType: 'DECRYPT' }))).toEqual({
      runtimeMode: 'DIRECT',
      featureStatus: 'DISABLED',
      operationType: 'SWITCH_DIRECT',
    });
  });
});
