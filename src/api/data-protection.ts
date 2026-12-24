/**
 * 数据保护治理 API。
 *
 * 前端只提交操作意图、原因码和审批信息；保护模式、数据状态和任务进度均由服务端判定。
 */
import { httpClient } from '@sparkzxl/ui-components';

export type ProtectionFeatureStatus = 'ENABLED' | 'DISABLED';
export type ProtectionRuntimeMode = 'PROTECTED' | 'DIRECT' | 'MIGRATION';
export type ProtectionDataState = 'PLAIN' | 'PROTECTED' | 'CONVERTING' | 'MIXED' | 'INVALID';
export type ProtectionOperationType = 'ENCRYPT' | 'DECRYPT';
export type ProtectionTaskStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'PAUSED'
  | 'VERIFYING'
  | 'READY_TO_SWITCH'
  | 'SWITCHING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'PRECHECK_FAILED'
  | 'ROLLBACK_REQUIRED';

export interface ProtectionModeStatus {
  scopeType: string;
  scopeId: string;
  featureStatus: ProtectionFeatureStatus;
  runtimeMode: ProtectionRuntimeMode;
  dataState: ProtectionDataState;
  modeVersion: number;
  previousMode?: string;
  lastOperationType?: string;
  reasonCode?: string;
  operatorId?: string;
  approvedBy?: string;
  switchedAt?: string;
  lastResultCode?: string;
  lastFailureReasonCode?: string;
}

export interface ProtectionModeSwitchRequest {
  expectedVersion: number;
  featureStatus: ProtectionFeatureStatus;
  runtimeMode: Exclude<ProtectionRuntimeMode, 'MIGRATION'>;
  taskId?: string;
  operationType: string;
  reasonCode: string;
  approvedBy?: string;
}

export interface ProtectionTaskCreateRequest {
  operationType: ProtectionOperationType;
  reasonCode: string;
  approvedBy?: string;
}

export interface ProtectionTaskField {
  ownerType: string;
  fieldCode: string;
  dataState: ProtectionDataState;
  totalCount: number;
  processedCount: number;
  successCount: number;
  failureCount: number;
  isolationCount: number;
  failureReasonCode?: string;
  cursorRecordId?: number;
  completed: boolean;
  version: number;
}

export interface ProtectionTask {
  taskId: string;
  operationType: ProtectionOperationType;
  operationDescription: string;
  scopeType: string;
  scopeId: string;
  status: ProtectionTaskStatus;
  statusDescription: string;
  ownerInstance?: string;
  totalCount: number;
  successCount: number;
  failureCount: number;
  isolationCount: number;
  startedAt?: string;
  finishedAt?: string;
  version: number;
  fields: ProtectionTaskField[];
}

const BASE = '/admin/data-protection';

export function getProtectionMode() {
  return httpClient.get<ProtectionModeStatus>({ url: `${BASE}/mode` });
}

export function switchProtectionMode(data: ProtectionModeSwitchRequest) {
  return httpClient.post<ProtectionModeStatus>({ url: `${BASE}/mode/switch`, data });
}

export function createProtectionTask(data: ProtectionTaskCreateRequest) {
  return httpClient.post<ProtectionTask>({ url: `${BASE}/tasks`, data });
}

export function getProtectionTask(taskId: string) {
  return httpClient.get<ProtectionTask>({ url: `${BASE}/tasks/${encodeURIComponent(taskId)}` });
}

export function pauseProtectionTask(taskId: string) {
  return httpClient.post<ProtectionTask>({ url: `${BASE}/tasks/${encodeURIComponent(taskId)}/pause` });
}

export function resumeProtectionTask(taskId: string) {
  return httpClient.post<ProtectionTask>({ url: `${BASE}/tasks/${encodeURIComponent(taskId)}/resume` });
}

export function cancelProtectionTask(taskId: string) {
  return httpClient.post<ProtectionTask>({ url: `${BASE}/tasks/${encodeURIComponent(taskId)}/cancel` });
}
