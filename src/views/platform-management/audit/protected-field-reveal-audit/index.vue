<template>
  <div class="protected-field-reveal-audit">
    <SpAlert
      type="info"
      show-icon
      class="page-alert"
      title="ATTEMPT 与 RESULT 分别记录揭示开始和结束；揭示原因只保留 SHA-256 摘要，审计数据不包含字段值或精确索引。"
    />

    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

    <div class="protected-field-reveal-table">
      <SpTable
        v-model:page-param="pageParam"
        auto-height="container"
        :data="tableData"
        :loading="Boolean(loading)"
        :total="pageTotal"
        :config="tableConfig"
        @event="handleTableEvent"
      >
        <template #fieldCodes="{ record }">
          <SpASpace wrap>
            <SpATag v-for="fieldCode in record.fieldCodes" :key="fieldCode" color="blue">
              {{ fieldCode }}
            </SpATag>
          </SpASpace>
        </template>
        <template #stage="{ record }">
          <SpATag :color="record.stage === 'RESULT' ? 'success' : 'blue'">{{ record.stage }}</SpATag>
        </template>
        <template #resultCode="{ record }">
          <SpATag :color="record.resultCode === 'OK' ? 'success' : 'red'">{{ record.resultCode }}</SpATag>
        </template>
      </SpTable>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { onMounted, ref } from 'vue';
  import dayjs, { type Dayjs } from 'dayjs';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';

  import jsonConfig from '@/pageconfig/protected-field-reveal-audit.json';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import {
    pageProtectedFieldRevealAudit,
    type ProtectedFieldRevealAuditQuery,
    type ProtectedFieldRevealAuditRecord,
  } from '@/api/protected-field-reveal-audit';

  type ProtectedFieldRevealAuditQueryForm = ProtectedFieldRevealAuditQuery & {
    timeRange?: [string | Dayjs, string | Dayjs];
  };

  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const { loading, setLoading } = useLoading(false);
  const tableData = ref<ProtectedFieldRevealAuditRecord[]>([]);
  const pageTotal = ref(0);
  const pageParam = ref<PageParam>({ current: 1, size: 20 });
  const queryParam = ref<ProtectedFieldRevealAuditQueryForm>({});

  const formatTime = (value?: string | dayjs.Dayjs) => (value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : undefined);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { timeRange, ...filters } = queryParam.value;
      const [startTime, endTime] = timeRange || [];
      const pageData = await pageProtectedFieldRevealAudit({
        ...filters,
        current: pageParam.value.current,
        size: pageParam.value.size,
        startTime: formatTime(startTime),
        endTime: formatTime(endTime),
      });
      tableData.value = pageData.records || [];
      pageTotal.value = Number.parseInt(String(pageData.total || 0), 10);
    } finally {
      setLoading(false);
    }
  };

  const search = () => {
    pageParam.value.current = 1;
    return fetchData();
  };

  const handleQueryEvent = useEventHandle({ search });
  const handleTableEvent = useEventHandle({ search: fetchData });

  onMounted(fetchData);
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body，alert/查询表单固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .protected-field-reveal-audit {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  // SpQueryForm 是 Fragment 根（查询区 div + 分隔线），挂 class 不生效；限定直接子代命中其内部查询区。
  .protected-field-reveal-audit > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .page-alert {
    flex: 0 0 auto;
    margin-bottom: 12px;
  }

  .protected-field-reveal-table {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    // 矮视口下容器量测会回退窗口公式（组件库修复待发版），保留宿主滚动入口兜底，分页器不越过卡片底边。
    overflow: auto;

    // PTable 未对外暴露 body 根的 class/styles 槽位；这里是 flex 容器防溢出约束，不覆盖组件内部视觉。
    :deep(.ptable-body) {
      min-width: 0;
    }
  }
</style>
