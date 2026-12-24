<template>
  <div class="outbox-container">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

    <SpTable
      v-model:page-param="pageParam"
      :data="tableData"
      :loading="Boolean(loading)"
      pagination
      :total="pageTotal"
      :config="tableConfig"
      @event="handleTableEvent"
    >
      <template #status="{ record }">
        <SpATag :color="statusColor(record.status)">{{ record.status }}</SpATag>
      </template>
      <template #payload="{ record }">
        <span class="payload-text">{{ record.payload }}</span>
      </template>
    </SpTable>
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/event-outbox.json';
  import { pageFlowEventOutbox, type FlowEventOutboxVO, type FlowEventOutboxDTO } from '@/api/flow-event-outbox';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<FlowEventOutboxDTO>({});
  const pageParam = ref<PageParam>({ current: 1, size: 15 });
  const tableData = ref<FlowEventOutboxVO[]>([]);
  const pageTotal = ref(0);
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const fetchData = async () => {
    setLoading(true);
    try {
      const page = await pageFlowEventOutbox(pageParam.value.current, pageParam.value.size, queryParam.value);
      tableData.value = page.records || [];
      pageTotal.value = Number.parseInt(String(page.total ?? 0), 10) || 0;
    } catch {
      // ResponseResult wrapper handles error display
    } finally {
      setLoading(false);
    }
  };

  // 查询表单的查询/重置都回到第 1 页；分页与刷新走纯查询（保留当前页）。
  const search = () => {
    pageParam.value.current = 1;
    return fetchData();
  };

  const handleQueryEvent = useEventHandle({ search });
  const handleTableEvent = useEventHandle({ search: fetchData });

  const statusColor = (status: string) => {
    const map: Record<string, string> = {
      PENDING: 'orange',
      PROCESSING: 'blue',
      SENT: 'success',
      FAILED: 'red',
    };
    return map[status] || 'default';
  };

  fetchData();
</script>

<style scoped>
  .outbox-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
  }
  .payload-text {
    font-family: monospace;
    font-size: 12px;
    color: var(--sp-color-text-tertiary);
  }
</style>
