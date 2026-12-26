<template>
  <div class="audit-page">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

    <div class="audit-page-table">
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
        <template #operator="{ record }">
          <div class="operator-cell">
            <span>{{ record.operator || '系统' }}</span>
            <span v-if="record.operatorId" class="muted-text">{{ record.operatorId }}</span>
          </div>
        </template>
        <template #category="{ record }">
          <SpATag color="blue">{{ record.category || '-' }}</SpATag>
        </template>
        <template #detail="{ record }">
          <SpATooltip :title="record.detail || '-'">
            <span class="ellipsis">{{ record.detail || '-' }}</span>
          </SpATooltip>
        </template>
        <template #requestUrl="{ record }">
          <SpATooltip :title="record.requestUrl || '-'">
            <span class="ellipsis">{{ record.requestUrl || '-' }}</span>
          </SpATooltip>
        </template>
        <template #consumeTime="{ record }">
          {{ formatConsumeTime(record.consumeTime) }}
        </template>
        <template #result="{ record }">
          <SpATag :color="resultColor(record as TenantAuditRecord)">{{ record.errorMsg ? '失败' : '成功' }}</SpATag>
        </template>
      </SpTable>
    </div>

    <SpAModal v-model:open="detailVisible" title="操作审计详情" :width="720" :footer="false" unmount-on-close>
      <SpADescriptions v-if="selected" :column="2" bordered size="small">
        <SpADescriptionsItem label="业务对象">{{ selected.category || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="业务号">{{ selected.bizNo || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="租户 ID">{{ selected.tenantId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="记录 ID">{{ selected.id }}</SpADescriptionsItem>
        <SpADescriptionsItem label="操作详情" :span="2">{{ selected.detail || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="操作人">{{ selected.operator || '系统' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="操作人 ID">{{ selected.operatorId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="客户端 IP">{{ selected.ip || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="请求地址">{{ selected.requestUrl || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="开始时间">{{ selected.startTime || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="完成时间">{{ selected.finishTime || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="耗时">{{ formatConsumeTime(selected.consumeTime) }}</SpADescriptionsItem>
        <SpADescriptionsItem label="Trace ID">{{ selected.traceId || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem v-if="selected.errorMsg" label="异常信息" :span="2">
          <span class="error-text">{{ selected.errorMsg }}</span>
        </SpADescriptionsItem>
        <SpADescriptionsItem label="记录时间">{{ selected.createdAt || '-' }}</SpADescriptionsItem>
      </SpADescriptions>
    </SpAModal>
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import dayjs from 'dayjs';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/operate-log.json';
  import { pageTenantAudit, type TenantAuditQuery, type TenantAuditRecord } from '@/api/tenant-audit';

  /** 查询表单里额外的时间范围字段（后端契约是 startTime / finishTime 两个字段）。 */
  type TenantAuditQueryForm = TenantAuditQuery & { timeRange?: [string | null, string | null] | null };

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<TenantAuditQueryForm>({});
  const pageParam = ref<PageParam>({ current: 1, size: 20 });
  const tableData = ref<TenantAuditRecord[]>([]);
  const pageTotal = ref(0);
  const selected = ref<TenantAuditRecord>();
  const detailVisible = ref(false);
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const buildQuery = (): TenantAuditQuery => {
    const { timeRange, ...rest } = queryParam.value;
    // datetime_range_select 已声明 valueFormat，因此区间值是 'YYYY-MM-DD HH:mm:ss' 字符串。
    const [start, end] = timeRange || [];
    return {
      ...rest,
      startTime: start ? dayjs(start).format('YYYY-MM-DD HH:mm:ss') : undefined,
      finishTime: end ? dayjs(end).format('YYYY-MM-DD HH:mm:ss') : undefined,
    };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const pageData = await pageTenantAudit({ current: pageParam.value.current, size: pageParam.value.size }, buildQuery());
      tableData.value = pageData.records || [];
      pageTotal.value = Number.parseInt(String(pageData.total || 0), 10);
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

  const openDetail = (record: TenantAuditRecord) => {
    selected.value = record;
    detailVisible.value = true;
  };

  const handleTableEvent = useEventHandle({
    search: fetchData,
    view: (record: TenantAuditRecord) => openDetail(record),
  });

  const resultColor = (record: TenantAuditRecord) => (record.errorMsg ? 'red' : 'success');

  const formatConsumeTime = (consumeTime?: number) => (consumeTime === undefined || consumeTime === null ? '-' : `${consumeTime} ms`);

  fetchData();
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body，查询表单固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .audit-page {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  // SpQueryForm 是 Fragment 根（查询区 div + 分隔线），挂 class 不生效；限定直接子代命中其内部查询区。
  .audit-page > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .audit-page-table {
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

  .operator-cell {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .muted-text {
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ellipsis {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .error-text {
    color: var(--sp-danger-6);
    word-break: break-word;
  }
</style>
