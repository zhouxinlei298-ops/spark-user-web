<template>
  <div class="protected-field-reveal-audit">
    <SpAlert
      type="info"
      show-icon
      class="page-alert"
      title="ATTEMPT 与 RESULT 分别记录揭示开始和结束；揭示原因只保留 SHA-256 摘要，审计数据不包含字段值或精确索引。"
    />

    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

    <SpTable
      v-model:page-param="pageParam"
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
  .protected-field-reveal-audit {
    min-width: 0;
  }

  .page-alert {
    margin-bottom: 12px;
  }
</style>
