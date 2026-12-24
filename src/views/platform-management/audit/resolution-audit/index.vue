<template>
  <div class="audit-container">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

    <SpACard v-if="Object.keys(metricsData).length" class="metrics-card">
      <template #title>指标快照</template>
      <SpADescriptions :column="3" size="small" bordered>
        <SpADescriptionsItem v-for="(value, key) in metricsData" :key="key" :label="key">
          {{ value }}
        </SpADescriptionsItem>
      </SpADescriptions>
    </SpACard>

    <SpTable
      v-model:page-param="pageParam"
      :data="tableData"
      :loading="Boolean(loading)"
      pagination
      :total="pageTotal"
      :config="tableConfig"
      @event="handleTableEvent"
    >
      <template #source="{ record }">
        <SpATag :color="sourceColor(record.source)">{{ record.sourceName || record.source }}</SpATag>
      </template>
      <template #flow="{ record }">
        <div>{{ record.flowName || record.flowKey || '-' }}</div>
        <span v-if="record.flowName && record.flowName !== record.flowKey" class="flow-key">{{ record.flowKey }}</span>
      </template>
      <template #result="{ record }">
        <SpATag :color="resultColor(record.result)">{{ record.resultName || record.result }}</SpATag>
      </template>
    </SpTable>

    <SpAModal v-model:open="detailVisible" title="解析审计详情" :width="680" :footer="false" unmount-on-close>
      <SpADescriptions v-if="selected" :column="2" bordered size="small">
        <SpADescriptionsItem label="时间">{{ selected.createdAt || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="Flow 类型">{{ selected.flowType || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="Flow">{{ selected.flowName || selected.flowKey || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="Flow Key">{{ selected.flowKey || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="来源">{{ selected.sourceName || selected.source || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="结果">{{ selected.resultName || selected.result || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="版本">{{ selected.version ?? '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="租户">{{ selected.tenantId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="客户端">{{ selected.clientId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="请求 ID">{{ selected.requestId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="原因" :span="2">{{ selected.reason || '-' }}</SpADescriptionsItem>
      </SpADescriptions>
    </SpAModal>
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/resolution-audit.json';
  import {
    pageFlowResolutionAudit,
    getFlowMetrics,
    type FlowResolutionAuditVO,
    type FlowResolutionAuditDTO,
  } from '@/api/flow-resolution-audit';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<FlowResolutionAuditDTO>({});
  const pageParam = ref<PageParam>({ current: 1, size: 15 });
  const tableData = ref<FlowResolutionAuditVO[]>([]);
  const pageTotal = ref(0);
  const metricsData = ref<Record<string, number>>({});
  const detailVisible = ref(false);
  const selected = ref<FlowResolutionAuditVO>();
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const fetchData = async () => {
    setLoading(true);
    try {
      const page = await pageFlowResolutionAudit(pageParam.value.current, pageParam.value.size, queryParam.value);
      tableData.value = page.records || [];
      // 后端 total 可能是字符串，直接赋值会让 antdv-next Pagination 抛「Invalid prop: total」告警。
      pageTotal.value = Number.parseInt(String(page.total ?? 0), 10) || 0;
    } catch {
      // ResponseResult wrapper handles error display
    } finally {
      setLoading(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      metricsData.value = (await getFlowMetrics()) || {};
    } catch {
      // metrics optional
    }
  };

  // 查询表单的查询/重置都回到第 1 页；分页与刷新走纯查询（保留当前页）。
  const search = () => {
    pageParam.value.current = 1;
    return fetchData();
  };

  const handleQueryEvent = useEventHandle({ search });
  const handleTableEvent = useEventHandle({
    search: fetchData,
    view: (record: FlowResolutionAuditVO) => {
      selected.value = record;
      detailVisible.value = true;
    },
  });

  const sourceColor = (source: string) => {
    const map: Record<string, string> = {
      PLATFORM_DEFAULT: 'blue',
      TENANT_CUSTOM: 'blue',
      BUILT_IN: 'orange',
      YAML_LOCAL: 'default',
    };
    return map[source] || 'default';
  };

  const resultColor = (result: string) => {
    const map: Record<string, string> = {
      RESOLVED: 'success',
      NOT_FOUND: 'orange',
      UNAVAILABLE: 'red',
      DISABLED: 'red',
      INVALID: 'red',
    };
    return map[result] || 'default';
  };

  fetchData();
  fetchMetrics();
</script>

<style lang="less" scoped>
  .flow-key {
    display: block;
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>

<style scoped>
  .audit-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
  }
  .metrics-card {
    max-height: 200px;
    overflow-y: auto;
  }
</style>
