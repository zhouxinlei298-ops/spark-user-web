<template>
  <div>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <SpTable :scrollbar="true" :data="tableData" :loading="Boolean(loading)" :config="tableConfig" @event="handleEvent">
      <template #operation="{ record }">
        <SpASpace :size="4">
          <SpAButton color="primary" variant="text" size="small" @click="editData(record as any)">编辑</SpAButton>
          <SpATooltip v-if="Number(record.isCustom) !== 1" title="国标地区不允许删除">
            <SpAButton type="text" size="small" danger disabled>删除</SpAButton>
          </SpATooltip>
          <SpAPopconfirm v-else title="您确定要删除吗?" @confirm="deleteData(record as any)">
            <SpAButton type="text" size="small" danger>删除</SpAButton>
          </SpAPopconfirm>
        </SpASpace>
      </template>
    </SpTable>
    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { FormRecord, TableRecord } from '@/types';
  import { tree, deleteById, getByCode } from '@/api/area';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/area.json';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建地区');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const editFormConfig = ref();
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  onMounted(() => {
    editFormConfig.value = resolveDependencies(editFormJson as any);
  });
  const tableData = ref<any[]>([]);
  const fetchData = async () => {
    setLoading(true);
    const param = {
      ...queryParam.value,
    };
    const treeData = await tree(param);
    setLoading(false);
    tableData.value = treeData;
  };
  fetchData();
  const addData = () => {
    editFormTitle.value = '新建地区';
    editParam.value = {};
    editFormVisible.value = true;
  };
  const deleteData = async (row: any) => {
    if (Number(row?.isCustom) !== 1) {
      Message.warning('国标地区不允许删除');
      return;
    }
    // 地区树以行政区划编码作为节点 id（树排序/父子关系使用），删除接口按数据库主键执行；
    // 先按编码取详情（与编辑弹窗 load 同一接口）再以真实主键删除。
    const detail = await getByCode({ id: row.id });
    if (!detail?.id) {
      Message.error('地区不存在或已删除');
      return;
    }
    const data = await deleteById({ id: detail.id });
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
    editFormTitle.value = '修改地区';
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
</script>
