/**
 * 平台 OSS 存储、用途绑定与分发目标管理 API。
 *
 * 类型不声明凭据引用；服务账号标识和密钥仅出现在保存请求中。
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';

export const OSS_PURPOSES = ['AUDIT_ARCHIVE', 'AUDIT_QUERY_RESULT', 'BUSINESS_ATTACHMENT', 'PUBLIC_ASSET'] as const;
export type OssPurpose = (typeof OSS_PURPOSES)[number];

/** 上传传输方式：auto 按内网 Endpoint 自动判定，relay 服务端中转，direct 浏览器直传（仅公网 Endpoint 有效）。 */
export const OSS_UPLOAD_TRANSFERS = ['auto', 'relay', 'direct'] as const;
export type OssUploadTransfer = (typeof OSS_UPLOAD_TRANSFERS)[number];

export const OSS_UPLOAD_TRANSFER_OPTIONS: { value: OssUploadTransfer; label: string }[] = [
  { value: 'auto', label: '自动判定（推荐）' },
  { value: 'relay', label: '服务端中转' },
  { value: 'direct', label: '浏览器直传（仅公网 Endpoint 有效）' },
];

export interface OssStorageConfigQuery {
  clientId?: string;
  name?: string;
  purpose?: OssPurpose;
  clientType?: string;
}

export interface OssStorageConfig {
  id: string;
  clientId: string;
  name: string;
  purpose: OssPurpose;
  clientType: string;
  endpoint: string;
  region?: string;
  domain?: string;
  bucketName: string;
  objectPrefix: string;
  revision: number;
  locationRevision: number;
  version: number;
  writeEnabled: boolean;
  readEnabled: boolean;
  retired: boolean;
  credentialsConfigured: boolean;
  fileFormat: string[];
  uploadTransfer: OssUploadTransfer;
}

export type OssStorageConfigSave = Omit<
  OssStorageConfig,
  'id' | 'clientId' | 'revision' | 'locationRevision' | 'version' | 'credentialsConfigured'
> & {
  clientId?: string;
  accessKey?: string;
  secretKey?: string;
};

export type OssStorageConfigUpdate = OssStorageConfigSave & {
  id: string;
};

export interface OssBinding {
  id: string;
  serviceCode: string;
  scopeType: string;
  scopeId: string;
  purpose: OssPurpose;
  configId: string;
  enabled: boolean;
  version: number;
}

export interface OssPublicationReceipt {
  taskId: string;
  publicationVersion: number;
  publicationStatus: string;
  targets: {
    targetId: string;
    dataId: string;
    groupName: string;
    taskId: string;
    publicationVersion: number;
    publicationStatus: string;
  }[];
}

export interface OssBucketCheckStatus {
  taskId: string;
  configRevision: number;
  operationType: string;
  status: string;
  capability: string;
  currentRevision: boolean;
  result?: {
    status: string;
    capability: string;
    bucketExists: boolean;
    privateBucketVerified: boolean;
    bucketCreated: boolean;
    serviceAccountCapability: string;
    errorCode?: string;
  };
}

export interface OssPublicationTarget {
  id: string;
  version: number;
  name: string;
  namespaceId: string;
  groupName: string;
  dataId: string;
  serviceCode: string;
  tenantScope: 'ALL' | 'SELECTED';
  tenantIds: string[];
  configIds: string[];
  enabled: boolean;
}

export interface OssTargetStatus {
  definition: OssPublicationTarget;
  publication: {
    databaseVersion: number;
    publishedVersion: number;
    status: string;
    publishedDigest?: string;
  };
}

export interface OssTargetOptions {
  namespaces: string[];
  groups: string[];
  services: string[];
  tenants: string[];
}

const configApi = {
  page: '/admin/platform/oss-storage-config/page',
  list: '/admin/platform/oss-storage-config/list',
  save: '/admin/platform/oss-storage-config/save',
  update: '/admin/platform/oss-storage-config/update',
  delete: '/admin/platform/oss-storage-config/delete',
  getById: '/admin/platform/oss-storage-config/getById',
  refreshNacos: '/admin/platform/oss-storage-config/refresh-nacos',
  bucketCheckSave: '/admin/platform/oss-storage-config/bucket-check/save',
  bucketCheckLatest: '/admin/platform/oss-storage-config/bucket-check/latest',
};

const bindingApi = {
  page: '/admin/platform/oss-purpose-binding/page',
  save: '/admin/platform/oss-purpose-binding/save',
  remove: '/admin/platform/oss-purpose-binding/delete',
};

const targetApi = {
  list: '/admin/platform/oss-publication-target/list',
  options: '/admin/platform/oss-publication-target/options',
  save: '/admin/platform/oss-publication-target/save',
  remove: '/admin/platform/oss-publication-target/delete',
  bootstrap: '/admin/platform/oss-publication-target/bootstrap',
};

export function page(pageParam: PageParam, queryParam: OssStorageConfigQuery) {
  return httpClient.post<PageRecord<OssStorageConfig>>({
    url: configApi.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(queryParam: OssStorageConfigQuery) {
  return httpClient.post<OssStorageConfig[]>({ url: configApi.list, data: queryParam });
}

export function getById(id: string) {
  return httpClient.get<OssStorageConfig>({ url: configApi.getById, params: { id } });
}

export function save(data: OssStorageConfigSave) {
  return httpClient.post<OssPublicationReceipt>({ url: configApi.save, data });
}

export function update(data: OssStorageConfigUpdate) {
  return httpClient.post<OssPublicationReceipt>({ url: configApi.update, data });
}

export function deleteById(id: string) {
  return httpClient.delete<OssPublicationReceipt>({ url: configApi.delete, params: { id } });
}

export function refreshNacos() {
  return httpClient.post<OssPublicationReceipt>({ url: configApi.refreshNacos });
}

export function saveBucketCheck(configId: string, expectedRevision: number, operationType: string) {
  return httpClient.post<OssBucketCheckStatus>({
    url: configApi.bucketCheckSave,
    data: { configId, expectedRevision, operationType },
  });
}

export function latestBucketCheck(configId: string) {
  return httpClient.get<OssBucketCheckStatus | null>({
    url: configApi.bucketCheckLatest,
    params: { configId },
  });
}

export function pageBindings(pageParam: PageParam) {
  return httpClient.post<PageRecord<OssBinding>>({ url: bindingApi.page, params: pageParam });
}

export function saveBinding(data: OssBinding) {
  return httpClient.post<OssPublicationReceipt>({ url: bindingApi.save, data });
}

export function deleteBinding(id: string, version: number) {
  return httpClient.delete<OssPublicationReceipt>({ url: bindingApi.remove, params: { id, version } });
}

export function listTargets() {
  return httpClient.post<OssTargetStatus[]>({ url: targetApi.list });
}

export function targetOptions() {
  return httpClient.get<OssTargetOptions>({ url: targetApi.options });
}

export function saveTarget(data: OssPublicationTarget) {
  return httpClient.post<OssPublicationReceipt>({ url: targetApi.save, data });
}

export function deleteTarget(id: string, version: number) {
  return httpClient.delete<void>({ url: targetApi.remove, params: { id, version } });
}

export function bootstrapTarget(targetId: string) {
  return httpClient.post<OssTargetStatus>({ url: targetApi.bootstrap, params: { targetId } });
}
