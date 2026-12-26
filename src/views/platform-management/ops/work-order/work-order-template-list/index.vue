<template>
  <div class="work-order-template-page">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <div class="work-order-template-table">
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        auto-height="container"
        :data="tableData"
        :loading="Boolean(loading)"
        pagination
        :total="pageTotal"
        :config="tableConfig"
        @event="handleTableEvent"
      />
    </div>
    <WorkOrderTemplateEdit :title="editFormTitle" :data="editParam" :open="editFormVisible" @event="handleEvent" />
    <WorkOrderTemplateField :data="fieldParam" :open="templateFieldVisible" @event="handleEvent" />
  </div>
</template>

<script lang="ts" setup>
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById } from '@/api/work-order-template';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/work-order-template.json';
  import WorkOrderTemplateEdit from './module/WorkOrderTemplateEdit.vue';
  import WorkOrderTemplateField from './module/WorkOrderTemplateField.vue';

  defineComponent({ WorkOrderTemplateEdit, WorkOrderTemplateField });
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建工单模板');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const templateFieldVisible = ref(false);
  const fieldParam = ref({});

  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  fetchData();

  const addData = () => {
    editFormTitle.value = '新建工单模板';
    editParam.value = {};
    editFormVisible.value = true;
  };

  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await fetchData();
    } else {
      Message.error({
        content: '删除失败',
        duration: 2,
      });
    }
  };

  const editData = (row: any) => {
    editFormTitle.value = '修改工单模板';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const settingField = (row: any) => {
    fieldParam.value = row;
    templateFieldVisible.value = true;
  };

  const search = () => {
    fetchData();
  };

  const closeModal = () => {
    editFormVisible.value = false;
    templateFieldVisible.value = false;
    editParam.value = {};
    fieldParam.value = {};
  };

  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    settingField,
    search,
    close: closeModal,
    refresh: fetchData,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    settingField,
    search: fetchData,
    close: closeModal,
    refresh: fetchData,
  });
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body，查询表单固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .work-order-template-page {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  // SpQueryForm 是 Fragment 根（查询区 div + 分隔线），挂 class 不生效；限定直接子代命中其内部查询区。
  .work-order-template-page > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .work-order-template-table {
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
