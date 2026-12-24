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
    >
      <template #fieldValues="{ record }">
        <SpASpace v-if="record.fieldValues && record.fieldValues.length && record.operationType !== 'INSERT'" wrap>
          <SpATag v-for="fv in record.fieldValues" :key="fv.fieldCode" color="blue"> {{ fv.fieldName }}: {{ fv.fieldValue }} </SpATag>
        </SpASpace>
        <span v-else style="color: var(--sp-color-text-quaternary)">-</span>
      </template>
      <template #orderStatus="{ record }">
        <SpStatusTag
          :value="record.orderStatus"
          :map="{
            '0': { text: record.orderStatusName, color: 'blue' },
            '1': { text: record.orderStatusName, color: 'success' },
            '2': { text: record.orderStatusName, color: 'red' },
          }"
        />
      </template>
    </SpTable>
    <WorkOrderEdit :title="editFormTitle" :data="editParam" :open="editFormVisible" @event="handleEvent" />
    <ExecuteSQLModal :open="executeModalVisible" :data="executeRow" @event="handleExecuteModalEvent" />
    <ExecuteTraceModal :open="traceModalVisible" :data="traceRow" @event="handleTraceModalEvent" />
  </div>
</template>

<script lang="ts" setup>
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page } from '@/api/work-order';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/work-order.json';
  import WorkOrderEdit from './module/WorkOrderEdit.vue';
  import ExecuteSQLModal from './module/ExecuteSQLModal.vue';
  import ExecuteTraceModal from './module/ExecuteTraceModal.vue';

  defineComponent({ WorkOrderEdit });
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建工单');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const executeModalVisible = ref(false);
  const executeRow = ref<any>({});
  const traceModalVisible = ref(false);
  const traceRow = ref<any>({});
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
  const addData = () => {
    editFormTitle.value = '新建工单';
    editParam.value = {};
    editFormVisible.value = true;
  };
  const executeSQLData = async (row: any) => {
    executeRow.value = row;
    executeModalVisible.value = true;
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改工单';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };
  const closeExecuteModal = () => {
    executeModalVisible.value = false;
    executeRow.value = {};
  };
  const viewTrace = (row: any) => {
    traceRow.value = row;
    traceModalVisible.value = true;
  };
  const closeTraceModal = () => {
    traceModalVisible.value = false;
    traceRow.value = {};
  };
  const handleEvent = useEventHandle({
    add: addData,
    executeSQL: executeSQLData,
    edit: editData,
    viewTrace,
    search,
    close: closeModal,
    refresh: fetchData,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    executeSQL: executeSQLData,
    edit: editData,
    viewTrace,
    search: fetchData,
    close: closeModal,
    refresh: fetchData,
  });
  const handleExecuteModalEvent = useEventHandle({
    close: closeExecuteModal,
    refresh: fetchData,
  });
  const handleTraceModalEvent = useEventHandle({
    close: closeTraceModal,
  });
</script>
