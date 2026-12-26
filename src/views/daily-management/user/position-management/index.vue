<template>
  <div class="position-page">
    <div class="position-toolbar">
      <SpAButton type="primary" @click="addData">
        <template #icon><SpIcon name="PlusOutlined" /></template>
        新建职位
      </SpAButton>
    </div>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <div class="position-table">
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
    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById } from '@/api/position';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/position.json';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建职位');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const editFormConfig = ref();
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  onMounted(() => {
    editFormConfig.value = resolveDependencies(editFormJson as any);
  });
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
    editFormTitle.value = '新建职位';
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
    editFormTitle.value = '修改职位';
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
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search,
    afterClose: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search: fetchData,
    afterClose: closeModal,
  });
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body，工具条与查询表单固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .position-page {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .position-toolbar {
    display: flex;
    flex: none;
    justify-content: flex-end;
    min-width: 0;
    padding-bottom: 12px;
  }

  // SpQueryForm 是 Fragment 根（div.query-form + 分割线），标签上的 class 不会透传；
  // 这里限定直接子代命中其内部根，作为固定区。
  .position-page > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .position-table {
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
