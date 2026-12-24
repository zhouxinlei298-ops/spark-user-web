import type {
  ProtectionDataState,
  ProtectionOperationType,
  ProtectionRuntimeMode,
  ProtectionTask,
  ProtectionTaskStatus,
} from '@/api/data-protection';

export interface ProtectionSwitchTarget {
  runtimeMode: Exclude<ProtectionRuntimeMode, 'MIGRATION'>;
  featureStatus: 'ENABLED' | 'DISABLED';
  operationType: string;
}

const TERMINAL_TASK_STATUSES: ProtectionTaskStatus[] = ['COMPLETED', 'FAILED', 'CANCELLED', 'PRECHECK_FAILED', 'ROLLBACK_REQUIRED'];

export function isProtectionTaskTerminal(status?: string): boolean {
  return TERMINAL_TASK_STATUSES.includes(status as ProtectionTaskStatus);
}

export function isProtectionTaskActive(status?: string): boolean {
  return Boolean(status) && !isProtectionTaskTerminal(status);
}

export function isProtectionTaskRunning(status?: string): boolean {
  return status === 'RUNNING';
}

export function isProtectionTaskPaused(status?: string): boolean {
  return status === 'PAUSED';
}

export function isProtectionTaskCancellable(status?: string): boolean {
  return status === 'PENDING' || status === 'RUNNING' || status === 'PAUSED';
}

export function resolveProtectionSwitchTarget(task?: ProtectionTask): ProtectionSwitchTarget | undefined {
  if (!task || task.status !== 'READY_TO_SWITCH') {
    return undefined;
  }
  if (task.operationType === 'ENCRYPT') {
    return { runtimeMode: 'PROTECTED', featureStatus: 'ENABLED', operationType: 'SWITCH_PROTECTED' };
  }
  if (task.operationType === 'DECRYPT') {
    return { runtimeMode: 'DIRECT', featureStatus: 'DISABLED', operationType: 'SWITCH_DIRECT' };
  }
  return undefined;
}

export function protectionTaskStatusLabel(status?: string): string {
  const labels: Record<ProtectionTaskStatus, string> = {
    PENDING: '待执行',
    RUNNING: '执行中',
    PAUSED: '已暂停',
    VERIFYING: '校验中',
    READY_TO_SWITCH: '待切换',
    SWITCHING: '切换中',
    COMPLETED: '已完成',
    FAILED: '失败',
    CANCELLED: '已取消',
    PRECHECK_FAILED: '预检失败',
    ROLLBACK_REQUIRED: '需要回滚',
  };
  return labels[status as ProtectionTaskStatus] || status || '-';
}

export function protectionTaskStatusColor(status?: string): string {
  const colors: Record<ProtectionTaskStatus, string> = {
    PENDING: 'default',
    RUNNING: 'processing',
    PAUSED: 'warning',
    VERIFYING: 'processing',
    READY_TO_SWITCH: 'purple',
    SWITCHING: 'processing',
    COMPLETED: 'success',
    FAILED: 'error',
    CANCELLED: 'default',
    PRECHECK_FAILED: 'error',
    ROLLBACK_REQUIRED: 'error',
  };
  return colors[status as ProtectionTaskStatus] || 'default';
}

export function protectionOperationLabel(operationType?: ProtectionOperationType | string): string {
  if (operationType === 'ENCRYPT') {
    return '一键加密';
  }
  if (operationType === 'DECRYPT') {
    return '一键解密';
  }
  return operationType || '-';
}

export function protectionRuntimeModeLabel(runtimeMode?: ProtectionRuntimeMode | string): string {
  const labels: Record<ProtectionRuntimeMode, string> = {
    PROTECTED: '保护运行',
    DIRECT: '直读直写',
    MIGRATION: '迁移中间态',
  };
  return labels[runtimeMode as ProtectionRuntimeMode] || runtimeMode || '-';
}

export function protectionDataStateLabel(dataState?: ProtectionDataState | string): string {
  const labels: Record<ProtectionDataState, string> = {
    PLAIN: '明文',
    PROTECTED: '已保护',
    CONVERTING: '转换中',
    MIXED: '混合',
    INVALID: '无效',
  };
  return labels[dataState as ProtectionDataState] || dataState || '-';
}

export function protectionDataStateColor(dataState?: ProtectionDataState | string): string {
  const colors: Record<ProtectionDataState, string> = {
    PLAIN: 'default',
    PROTECTED: 'success',
    CONVERTING: 'processing',
    MIXED: 'error',
    INVALID: 'error',
  };
  return colors[dataState as ProtectionDataState] || 'default';
}
