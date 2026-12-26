<template>
  <div class="subject-field-panel">
    <div class="panel-toolbar">
      <div class="panel-title">
        <span class="title-text">{{ subjectName }}扩展属性</span>
        <SpASwitch
          v-model:checked="subjectEnabled"
          :disabled="templateRowId === null"
          :loading="statusLoading"
          checked-children="启用"
          un-checked-children="禁用"
          @change="handleStatusChange"
        />
      </div>
    </div>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <div class="panel-table">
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
    <FieldEditModal :open="editFormVisible" :data="editParam" @event="handleEvent" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page as pageTemplate, updateTemplate } from '@/api/template';
  import { page as pageField, deleteById } from '@/api/template-field';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/template-field.json';
  import FieldEditModal from './FieldEditModal.vue';

  interface Props {
    templateCode: string;
    subjectName: string;
  }

  const props = withDefaults(defineProps<Props>(), {
    templateCode: '',
    subjectName: '',
  });

  const { loading, setLoading } = useLoading(true);
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);

  // 主体模板行：字段挂在模板行上，编码由服务端封闭枚举保证，缺行时服务端懒补齐
  const templateRowId = ref<number | null>(null);
  const subjectEnabled = ref(false);
  const statusLoading = ref(false);

  const fetchTemplateRow = async () => {
    if (!props.templateCode) return;
    const pageData = await pageTemplate({ current: 1, size: 1 }, { templateCode: props.templateCode });
    const row = (pageData.records || [])[0];
    templateRowId.value = row ? row.id : null;
    subjectEnabled.value = Boolean(row?.status);
  };

  // 数据来源取值与后端 sys_template_field.data_source 字典保持一致
  const DATA_SOURCE_NAMES: Record<string, string> = {
    dict: '数据字典',
    fill: '页面输入',
    area: '地区',
  };

  const fetchData = async () => {
    if (!props.templateCode) return;
    setLoading(true);
    const pageData = await pageField(pageParam.value, { templateCode: props.templateCode, ...queryParam.value });
    setLoading(false);
    tableData.value = (pageData.records || []).map((row: any) => ({
      ...row,
      dataSourceName: DATA_SOURCE_NAMES[row.dataSource] || '-',
    }));
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };

  const refresh = () => {
    fetchTemplateRow();
    fetchData();
  };
  refresh();

  watch(
    () => props.templateCode,
    () => {
      queryParam.value = {};
      pageParam.value = { current: 1, size: 10 };
      refresh();
    },
  );

  const handleStatusChange = async (checked: any) => {
    if (templateRowId.value === null) return;
    statusLoading.value = true;
    try {
      await updateTemplate({ id: templateRowId.value, status: Boolean(checked) });
      Message.success(checked ? '已启用' : '已禁用');
    } finally {
      statusLoading.value = false;
    }
  };

  const addData = () => {
    editParam.value = {
      templateCode: props.templateCode,
      isVisible: true,
      isUnique: false,
      allowNull: true,
      allowEdit: true,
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

  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search,
    reset,
    close: closeModal,
    success: refreshAfterEditSubmit,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search: fetchData,
    reset,
    close: closeModal,
    success: refreshAfterEditSubmit,
  });
</script>

<style scoped lang="less">
  // 列表页高度契约：面板作为页签内容区的 flex 子项填满内容区，工具条与查询表单固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .subject-field-panel {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 8px 0;
  }

  .panel-toolbar {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    min-width: 0;
    margin-bottom: 12px;
  }

  // SpQueryForm 是双根组件（.query-form 与末尾一条分隔线），不能挂 class；限定面板直接子代命中其内部根节点。
  .subject-field-panel > :deep(.query-form),
  .subject-field-panel > :deep(.ant-divider) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .panel-table {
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

  .panel-title {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .title-text {
    font-size: 15px;
    font-weight: 500;
  }
</style>
