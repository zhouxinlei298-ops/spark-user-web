/**
 * 平台 IAM 签名密钥管理 API。
 *
 * 类型只声明后端可公开的元数据，避免把私钥、文件路径或摘要引入前端模型。
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { PublishSigningKeyCommand, SigningKeyLifecycleCommand, SigningKeyRecord } from '@/types/api';

export type { PublishSigningKeyCommand, SigningKeyLifecycleCommand, SigningKeyRecord, SigningKeyState } from '@/types/api';

const BASE = '/admin/platform/signing-keys';

export function listSigningKeys() {
  return httpClient.get<SigningKeyRecord[]>({ url: BASE });
}

export function publishSigningKey(data: PublishSigningKeyCommand) {
  return httpClient.post<SigningKeyRecord>({ url: `${BASE}/publish`, data });
}

export function activateSigningKey(id: number, data: SigningKeyLifecycleCommand) {
  return httpClient.post<SigningKeyRecord>({ url: `${BASE}/${id}/activate`, data });
}

export function retireSigningKey(id: number, data: SigningKeyLifecycleCommand) {
  return httpClient.post<SigningKeyRecord>({ url: `${BASE}/${id}/retire`, data });
}

export function revokeSigningKey(id: number, data: SigningKeyLifecycleCommand) {
  return httpClient.post<SigningKeyRecord>({ url: `${BASE}/${id}/revoke`, data });
}
