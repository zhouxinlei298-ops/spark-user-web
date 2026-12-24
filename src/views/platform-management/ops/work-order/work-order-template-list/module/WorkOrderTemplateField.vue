<template>
  <SpAModal v-model:open="modalVisible" :title="title" :width="1000" ok-text="确定" @ok="handleClose" @cancel="handleClose">
    <div class="work-order-template-field-content">
      <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        :scroll="{ y: 350 }"
        :data="tableData"
        :loading="Boolean(loading)"
        pagination
        :total="pageTotal"
        :config="tableConfig"
        @event="handleTableEvent"
      />
      <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { ref, computed, watch } from 'vue';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById } from '@/api/work-order-template-field';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/work-order-template-field.json';
  import { resolveDependencies } from './work-order-template-field-data-handlers';
  import editFormJson from './work-order-template-field-data-config.json';

  interface Props {
    open: boolean;
    data?: { id?: string | number; name?: string };
  }

  const props = withDefaults(defineProps<Props>(), {
    open: false,
    data: () => ({}),
  });

  const emit = defineEmits(['event']);

  const modalVisible = computed({
    get: () => props.open,
    set: (val) => {
      if (!val) {
        emit('event', 'close');
      }
    },
  });

  const title = computed(() => `【${props.data?.name || ''} 】- 工单模板字段配置`);

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建字段');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const editFormConfig = ref();
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  editFormConfig.value = resolveDependencies(editFormJson as any);

  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);

  const fetchData = async () => {
    if (!props.data?.id) return;
    setLoading(true);
    const pageData = await page(pageParam.value, { templateId: props.data.id, ...queryParam.value });
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };

  watch(
    () => props.open,
    (newVisible) => {
      if (newVisible && props.data?.id) {
        queryParam.value = {};
        fetchData();
      }
    },
  );

  const addData = () => {
    editFormTitle.value = '新建字段';
    editParam.value = {
      templateId: props.data?.id,
      status: true,
    };
    editFormVisible.value = true;
  };

  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await fetchData();
    } else {
      Message.error('删除失败');
    }
  };

  const editData = (row: any) => {
    editFormTitle.value = '修改字段';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const search = () => {
    pageParam.value.current = 1;
    fetchData();
  };

  const reset = () => {
    queryParam.value = {};
    pageParam.value.current = 1;
    fetchData();
  };

  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };

  const refreshAfterEditSubmit = () => {
    closeModal();
    fetchData();
  };

  const handleClose = () => {
    emit('event', 'close');
  };

  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search,
    reset,
    afterClose: closeModal,
    success: refreshAfterEditSubmit,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search: fetchData,
    reset,
    afterClose: closeModal,
    success: refreshAfterEditSubmit,
  });
</script>

<style scoped lang="less">
  .work-order-template-field-content {
    padding: 0;
  }
</style>
