<template>
  <div class="iam-event-page">
    <h2 class="iam-event-title">{{ t('menu.audit_center.iam_observability_event') }}</h2>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleQueryEvent" />
    <div class="iam-event-table">
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        auto-height="container"
        :height-offset="12"
        :data="tableData"
        :loading="Boolean(loading)"
        pagination
        :total="pageTotal"
        :config="tableConfig"
        @event="handleTableEvent"
      >
        <template #dimension="{ record }">
          <SpATooltip :title="record.dimension">
            {{ record.dimensionName || record.dimension || '-' }}
          </SpATooltip>
        </template>
        <template #eventType="{ record }">
          <SpATooltip :title="record.eventType">
            {{ record.eventTypeName || record.eventType || '-' }}
          </SpATooltip>
        </template>
        <template #result="{ record }">
          <SpATooltip :title="record.result">
            <SpATag :color="resultColor(record.result)">{{ record.resultName || record.result || '-' }}</SpATag>
          </SpATooltip>
        </template>
        <template #grantType="{ record }">
          <SpATooltip :title="record.grantType">
            {{ record.grantTypeName || record.grantType || '-' }}
          </SpATooltip>
        </template>
      </SpTable>
    </div>

    <SpAModal v-model:open="detailVisible" title="安全事件详情" :width="680" :footer="false" unmount-on-close>
      <SpADescriptions v-if="selected" :column="1" bordered size="small">
        <SpADescriptionsItem label="发生时间">{{ selected.occurredAt || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="记录时间">{{ selected.recordedAt || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="事件 ID">{{ selected.eventId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="维度">{{ selected.dimensionName || selected.dimension || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="事件类型">{{ selected.eventTypeName || selected.eventType || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="结果">{{ selected.resultName || selected.result || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="错误码">{{ selected.errorCode || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="租户">{{ selected.tenantId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="应用">{{ selected.appId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="授权类型">{{ selected.grantTypeName || selected.grantType || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="关联 ID">{{ selected.correlationId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="受控属性">
          <pre class="attributes">{{ selected.attributesJson || '-' }}</pre>
        </SpADescriptionsItem>
      </SpADescriptions>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/iam-observability-event.json';
  import {
    getIamObservabilityEvent,
    pageIamObservabilityEvents,
    type IamObservabilityEventQuery,
    type IamObservabilityEventVO,
  } from '@/api/iam-observability-event';

  const { t } = useI18n();
  const { loading, setLoading } = useLoading(true);
  const detailLoading = ref(false);
  const detailVisible = ref(false);
  const selectedId = ref<number>();
  const selected = ref<IamObservabilityEventVO>();
  const queryParam = ref<IamObservabilityEventQuery>({});
  const pageParam = ref<PageParam>({ current: 1, size: 15 });
  const tableData = ref<IamObservabilityEventVO[]>([]);
  const pageTotal = ref(0);
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const fetchData = async () => {
    setLoading(true);
    try {
      const page = await pageIamObservabilityEvents(pageParam.value.current, pageParam.value.size, queryParam.value);
      tableData.value = page.records || [];
      // 后端 total 可能是字符串，直接赋值会让 antdv-next Pagination 抛「Invalid prop: total」告警。
      pageTotal.value = Number.parseInt(String(page.total ?? 0), 10) || 0;
    } finally {
      setLoading(false);
    }
  };

  const search = () => {
    pageParam.value.current = 1;
    return fetchData();
  };

  const openDetail = async (id: number) => {
    selectedId.value = id;
    selected.value = undefined;
    detailLoading.value = true;
    try {
      selected.value = await getIamObservabilityEvent(id);
      detailVisible.value = true;
    } finally {
      detailLoading.value = false;
    }
  };

  const handleQueryEvent = useEventHandle({ search });
  const handleTableEvent = useEventHandle({
    search: fetchData,
    view: (record: IamObservabilityEventVO) => {
      openDetail(record.id);
    },
  });

  const resultColor = (result?: string) => {
    const colors: Record<string, string> = { SUCCESS: 'success', WARNING: 'orange', FAILURE: 'red' };
    return colors[result || ''] || 'default';
  };

  fetchData();
</script>

<style scoped lang="less">
  // 独立表格宿主随筛选区高度变化，底部留白也计入页面可用空间。
  .iam-event-page {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 20px 24px 24px;
    overflow: auto;
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
  }

  .iam-event-title {
    flex: 0 0 auto;
    margin: 0 0 20px;
    color: var(--sp-color-text-primary);
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
  }

  // SpQueryForm 是多根组件，写在它上的 class 不会生效；用限定直接子代的写法命中组件内部那一层。
  .iam-event-page > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .iam-event-table {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    // 极矮视口下容器测量会回退窗口公式，仍保留访问表格和分页的滚动入口。
    overflow: auto;

    // PTable 未对外暴露 body 根的 class/styles 槽位；此处的 min-width:0 是 flex 容器防溢出约束，
    // 不是覆盖组件内部视觉。待组件库补槽位后再迁移。
    :deep(.ptable-body) {
      min-width: 0;
    }
  }

  .attributes {
    max-height: 240px;
    margin: 0;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }
</style>
