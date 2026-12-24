<template>
  <div>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <SpTable
      v-model:page-param="pageParam"
      :scrollbar="true"
      :data="tableData"
      :loading="Boolean(loading)"
      pagination
      :total="pageTotal"
      :config="tableConfig"
      @event="handleTableEvent"
    />
  </div>
</template>

<script lang="ts" setup>
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page } from '@/api/login-log';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/login-log.json';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  fetchData();
  const search = () => {
    fetchData();
  };
  const handleEvent = useEventHandle({
    search,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    search: fetchData,
  });
</script>
