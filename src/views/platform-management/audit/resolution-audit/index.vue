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

    <div class="audit-table">
      <SpTable
        v-model:page-param="pageParam"
        auto-height="container"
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
    </div>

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
  /* 列表页高度契约：页面根填满 Card body，查询表单与指标快照固定，表格宿主吃剩余高度；
     SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。 */
  .audit-container {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    min-height: 0;
    padding: 12px;
    /* 兜底：本页固定区较高（查询表单 + 指标快照），视口矮于约 730px 时表格已无空间；
       此时让整个内容区可以滚动，而不是把表格挤出卡片。正常视口下不会出现滚动条。 */
    overflow: auto;
  }

  /* SpQueryForm 是多根组件，写在它上的 class 不会生效；用限定直接子代的写法命中组件内部那一层。 */
  .audit-container > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .metrics-card {
    flex: 0 0 auto;
    max-height: 200px;
    overflow-y: auto;
  }

  .audit-table {
    flex: 1 1 0;
    min-width: 0;
    /* 表格区至少保留这个高度：再矮时容器量测结果不为正，组件库会回退成按窗口高度计算，表格就被挤出卡片。 */
    min-height: 180px;
    /* 矮视口下容器量测会回退窗口公式（组件库修复待发版），保留宿主滚动入口兜底。 */
    overflow: auto;
  }

  /* PTable 未对外暴露 body 根的 class/styles 槽位；这里是 flex 容器防溢出约束，不覆盖组件内部视觉。
     本块是纯 CSS，:deep 必须写在顶层：嵌套在宿主规则内会被编译成命中不了的 [data-v] .ptable-body。 */
  .audit-table :deep(.ptable-body) {
    min-width: 0;
  }
</style>
