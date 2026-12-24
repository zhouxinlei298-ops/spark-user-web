/**
 * 「完整拓扑」新标签页的 URL 构造。
 *
 * 三种定位方式互斥，顺序即优先级：
 * 1. `draftId`：草稿图；草稿 ID 是雪花号（19 位），**必须按字符串透传**，`Number()` 会丢精度。
 * 2. `tenantId` + `flowType`：租户解析图；缺少 `tenantId` 会退化成平台已发布版本，与弹窗内容不符。
 * 3. `flowKey` + `version`：平台已发布版本图。
 */

export interface TopologyFlowRef {
  flowKey?: string;
  version?: number | null;
  flowType?: string;
}

export interface TopologyTargetQuery {
  draftId?: string;
  tenantId?: string;
}

export function buildTopologyViewerUrl(flow: TopologyFlowRef | null | undefined, target?: TopologyTargetQuery | null): string {
  if (!flow) return '';
  const params = new URLSearchParams();
  if (target?.draftId) {
    params.set('draftId', target.draftId);
  } else if (target?.tenantId && flow.flowType) {
    params.set('tenantId', target.tenantId);
    params.set('flowType', flow.flowType);
  } else if (flow.flowKey && flow.version != null) {
    params.set('flowKey', flow.flowKey);
    params.set('version', String(flow.version));
    if (flow.flowType) params.set('flowType', flow.flowType);
  }
  return `/flow-management/flow-viewer?${params.toString()}`;
}
