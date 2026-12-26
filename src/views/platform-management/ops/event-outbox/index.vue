<template>
  <div class="outbox-container">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

    <div class="outbox-table">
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
        <template #status="{ record }">
          <SpATag :color="statusColor(record.status)">{{ record.status }}</SpATag>
        </template>
        <template #payload="{ record }">
          <span class="payload-text">{{ record.payload }}</span>
        </template>
      </SpTable>
    </div>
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
  /* 列表页高度契约：页面根填满 Card body，查询表单固定，表格宿主吃剩余高度；
     SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。 */
  .outbox-container {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    min-height: 0;
    padding: 12px;
  }
  /* SpQueryForm 是 Fragment 根（查询区 div + 分隔线），挂 class 不生效；限定直接子代命中其内部查询区。 */
  .outbox-container > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }
  .outbox-table {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    /* 矮视口下容器量测会回退窗口公式（组件库修复待发版），保留宿主滚动入口兜底，分页器不越过卡片底边。 */
    overflow: auto;
  }
  /* PTable 未对外暴露 body 根的 class/styles 槽位；这里是 flex 容器防溢出约束，不覆盖组件内部视觉。
     本块是纯 CSS、没有预处理器展开嵌套：这条 :deep 规则必须写在顶层，才能编译成 .宿主[data-v] .ptable-body。 */
  .outbox-table :deep(.ptable-body) {
    min-width: 0;
  }
  .payload-text {
    font-family: monospace;
    font-size: 12px;
    color: var(--sp-color-text-tertiary);
  }
</style>
