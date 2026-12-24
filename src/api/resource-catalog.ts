/**
 * 全局唯一 API 资源目录与应用协议档案 API。
 *
 * <p>对应后端 {@code /admin/application/resource-catalog/**}。资源目录按 resourceIndicator
 * 全局唯一（TENANT 私有 / PLATFORM 平台共享）；应用资源绑定决定运行期允许的 resource/audience
 * 集合，「前端看到的可选资源」必须来自 {@link listEnabledResources}，与运行期准入永远同源。</p>
 */
import { httpClient } from '@sparkzxl/ui-components';

const BASE = '/admin/application/resource-catalog';

/** 应用当前有效的资源受众绑定。 */
export interface ResourceBindingView {
  resourceIndicator: string;
  /** 显式受众；未单独配置时等于资源 URI */
  audience: string;
  version: number;
}

/** 应用协议档案；应用未登记、profile 停用或配置非法时后端返回 null（fail-closed）。 */
export interface ApplicationProtocolProfileView {
  appId: string;
  tenantId: string;
  /** apollo-projected / standard-jwt-oidc / introspection-only */
  protocolProfile: string;
  /** 部署级受众策略：pass-through / default-client / required-resource（未配置部署策略时为 pass-through） */
  audiencePolicy: string;
  profileVersion: number;
  resources: ResourceBindingView[];
  introspectionCallerTrusted: boolean;
  introspectionExposable: boolean;
}

/** API 资源目录行。 */
export interface ApiResourceView {
  /** 全局唯一的规范化绝对资源 URI */
  resourceIndicator: string;
  displayName?: string;
  resourceType?: string;
  /** TENANT 租户私有 / PLATFORM 平台共享 */
  resourceScope: string;
  tenantId?: string;
  /** 管理面默认受众建议，不作为运行期隐式回退 */
  defaultAudience?: string;
  enabled?: boolean;
  version?: number;
}

export interface ApiResourceQuery {
  resourceScope?: string;
  enabled?: boolean;
  keyword?: string;
}

export interface ApiResourceSaveRequest {
  resourceIndicator: string;
  displayName?: string;
  resourceType?: string;
  resourceScope?: string;
  defaultAudience?: string;
  enabled?: boolean;
  /** 更新时必填：要求匹配的当前版本；新建留空 */
  expectedVersion?: number;
}

export interface ApplicationBindingSaveRequest {
  appId: string;
  resourceIndicator: string;
  /** 为空时运行期等于资源 URI */
  audience?: string;
  enabled?: boolean;
  /** 更新时必填：要求匹配的当前绑定版本；新建留空 */
  expectedVersion?: number;
}

/** 查询应用协议档案与当前有效资源绑定。 */
export function getProtocolProfile(appId: string) {
  return httpClient.get<ApplicationProtocolProfileView | null>({
    url: `${BASE}/profile/${encodeURIComponent(appId)}`,
  });
}

/** 资源目录分页；过滤参数走查询串。 */
export function pageResource(current: number, size: number, query: ApiResourceQuery) {
  return httpClient.post<{ records: ApiResourceView[]; total: number | string }>({
    url: `${BASE}/page`,
    params: { current, size, ...query },
  });
}

/** 列出全部启用资源（下拉选择专用，与运行期准入同源）。 */
export function listEnabledResources(resourceScope?: string) {
  return httpClient.post<ApiResourceView[]>({ url: `${BASE}/list`, params: { resourceScope } });
}

/** 登记或更新资源目录行；返回规范化后的资源 URI。 */
export function saveResource(data: ApiResourceSaveRequest) {
  return httpClient.post<string>({ url: `${BASE}/resource/save`, data });
}

/** 启用或停用资源目录行；停用后运行期对该资源失败关闭。 */
export function updateResourceStatus(data: { resourceIndicator: string; enabled: boolean; expectedVersion?: number }) {
  return httpClient.post<string>({ url: `${BASE}/resource/status`, data });
}

/** 登记或更新应用资源绑定。 */
export function saveBinding(data: ApplicationBindingSaveRequest) {
  return httpClient.post<string>({ url: `${BASE}/binding/save`, data });
}

/** 删除应用资源绑定。 */
export function removeBinding(data: { appId: string; resourceIndicator: string }) {
  return httpClient.post<string>({ url: `${BASE}/binding/remove`, data });
}

/** CAS 保存应用内省范围登记；版本冲突由后端拒绝。 */
export function saveIntrospectionScope(data: {
  appId: string;
  introspectionCallerTrusted: boolean;
  introspectionExposable: boolean;
  expectedVersion: number;
}) {
  return httpClient.post<string>({ url: `${BASE}/profile/introspection-scope`, data });
}
