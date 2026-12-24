<template>
  <SpASpace orientation="vertical" style="width: 100%">
    <SpAlert title="【是否限制登录】勾选后，控制本应用哪些用户可以登录。" />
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
    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
  </SpASpace>
</template>

<script lang="ts" setup>
  import { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/application-scope-user.json';
  import { FormRecord, TableRecord } from '@/types';
  import { deleteById, page } from '@/api/application-scope-user';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import editConfig from './data-config-scope-user.json';

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: String,
      required: false,
      default: () => {
        return '';
      },
    },
  });
  const { loading, setLoading } = useLoading(true);
  const appId = ref('');
  const queryParam = ref({
    appId: '',
  });
  const editFormTitle = ref('新建应用授权用户');
  const editFormVisible = ref(false);
  const editFormConfig = editConfig as unknown as FormRecord;
  const editParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    queryParam.value.appId = appId.value;
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  const addData = () => {
    editFormTitle.value = '新建应用授权用户';
    editParam.value = {
      appId: appId.value,
    };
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
    editFormTitle.value = '修改应用授权用户';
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
  watch(
    () => props.data,
    (newVal) => {
      if (newVal) {
        appId.value = newVal;
      }
    },
    {
      immediate: true,
    },
  );
  watch(
    () => props.open,
    (newVal) => {
      if (newVal) {
        fetchData();
      }
    },
    {
      immediate: true,
    },
  );
</script>
