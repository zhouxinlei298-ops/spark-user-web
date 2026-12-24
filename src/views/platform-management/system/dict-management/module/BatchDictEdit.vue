<template>
  <SpAModal
    :open="open"
    :width="980"
    :mask-closable="false"
    :confirm-loading="saving"
    :ok-text="`保存全部（${rows.length}）`"
    :title="title"
    @cancel="handleCancel"
    @ok="handleSave"
  >
    <SpADescriptions :column="4" size="small" class="batch-dict-category">
      <SpADescriptionsItem v-for="item in categoryDescriptions" :key="item.label" :label="item.label">
        {{ item.value }}
      </SpADescriptionsItem>
    </SpADescriptions>

    <div class="batch-dict-toolbar">
      <SpAButton type="primary" @click="openAddDialog">
        <template #icon>
          <SpIcon name="icon-plus" />
        </template>
        添加字典项
      </SpAButton>
    </div>

    <SpATable
      :data-source="rows"
      :pagination="false"
      :scroll="{ y: 360 }"
      bordered
      row-key="rowKey"
      class="batch-dict-table"
      :columns="migratedTableColumns8"
    >
      <template #emptyText>
        <SpAEmpty description="暂无字典项，点击上方按钮添加" />
      </template>
      <template #bodyCell="{ index, column, record }">
        <template v-if="column.key === 'column_0_1'">
          {{ index + 1 }}
        </template>
        <template v-if="column.key === 'column_6_2'">
          <SpATag :color="record.status ? 'success' : 'default'">{{ record.status ? '启用' : '禁用' }}</SpATag>
        </template>
        <template v-if="column.key === 'column_7_3'">
          <SpATypographyLink @click="openEditDialog(index)">编辑</SpATypographyLink>
          <SpADivider vertical />
          <SpATypographyLink type="danger" @click="removeRow(index)">删除</SpATypographyLink>
        </template>
      </template>
    </SpATable>

    <SpAModal
      :open="itemDialogVisible"
      :width="800"
      :mask-closable="false"
      :confirm-loading="itemSaving"
      :title="itemDialogTitle"
      @cancel="closeItemDialog"
      @ok="confirmItemDialog"
    >
      <SpAForm ref="itemFormRef" :model="itemForm" layout="vertical">
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="dataCode" label="数据编码" :rules="[{ required: true, message: '请输入数据编码' }]">
              <SpAInput v-model:value="itemForm.dataCode" placeholder="请输入数据编码" allow-clear />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="dataName" label="数据名称" :rules="[{ required: true, message: '请输入数据名称' }]">
              <SpAInput v-model:value="itemForm.dataName" placeholder="请输入数据名称" allow-clear />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="dataValue" label="数据值" :rules="[{ required: true, message: '请输入数据值' }]">
              <SpAInput v-model:value="itemForm.dataValue" placeholder="请输入数据值" allow-clear />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="dataTags" label="数据标签">
              <SpSelectCreate v-model="dataTagsModel" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="universalStandardCode" label="通用标准代码">
              <SpAInput v-model:value="itemForm.universalStandardCode" placeholder="请输入通用标准代码" allow-clear />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="sort" label="排序">
              <SpAInputNumber v-model:value="itemForm.sort" :min="0" placeholder="0" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="status" label="状态">
              <SpASwitch v-model:checked="itemForm.status" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpAFormItem name="remark" label="备注">
              <SpATextarea v-model:value="itemForm.remark" placeholder="请输入备注" allow-clear :auto-size="{ minRows: 2, maxRows: 4 }" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </SpAForm>
    </SpAModal>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { ref, watch, computed } from 'vue';
  import { message as Message } from 'antdv-next';
  import { batchSaveDict, DictCategory, DictSaveItem } from '@/api/dict';

  const migratedTableColumns8 = [
    {
      title: '序号',
      width: 60,
      align: 'center',
      key: 'column_0_1',
    },
    {
      title: '数据编码',
      dataIndex: 'dataCode',
      width: 130,
      key: 'column_1_2',
    },
    {
      title: '数据名称',
      dataIndex: 'dataName',
      width: 130,
      key: 'column_2_2',
    },
    {
      title: '数据值',
      dataIndex: 'dataValue',
      width: 120,
      key: 'column_3_2',
    },
    {
      title: '数据标签',
      dataIndex: 'dataTags',
      width: 120,
      key: 'column_4_2',
    },
    {
      title: '排序',
      dataIndex: 'sort',
      width: 70,
      align: 'center',
      key: 'column_5_2',
    },
    {
      title: '状态',
      width: 80,
      align: 'center',
      key: 'column_6_2',
    },
    {
      title: '操作',
      width: 120,
      align: 'center',
      fixed: 'right',
      key: 'column_7_3',
    },
  ] as any[];

  const props = defineProps<{
    open: boolean;
    title: string;
    /** 字典类别：服务端 DictCategoryVO，类型编码放在 code 上（没有 dataType 字段） */
    category: DictCategory;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', val: boolean): void;
    (e: 'success'): void;
  }>();

  // 类型基础信息
  const typeTextMap: Record<string, string> = { system: '系统', business: '业务' };
  /** 批量提交需要的字典类型编码：字典项接口的 dataType 对应类别接口的 code */
  const categoryDataType = computed<string>(() => props.category?.code || '');
  const formatStatus = (s: any): string => {
    if (s === undefined) return '-';
    return s ? '启用' : '禁用';
  };
  const categoryDescriptions = computed(() => {
    const c = props.category;
    return [
      { label: '类别名称', value: c.name || '-' },
      { label: '类型编码', value: c.code || '-' },
      { label: '配置类型', value: (c.type && typeTextMap[c.type]) || '-' },
      { label: '状态', value: formatStatus(c.status) },
    ];
  });

  // 表格行数据
  type BatchRow = DictSaveItem & { rowKey: string };
  const rows = ref<BatchRow[]>([]);
  const saving = ref(false);
  let rowSeq = 0;

  const resetRows = () => {
    rowSeq = 0;
    rows.value = [];
  };

  watch(
    () => props.open,
    (val) => {
      if (val) resetRows();
    },
  );

  const removeRow = (index: number) => rows.value.splice(index, 1);

  // 行录入弹框（新增 / 编辑共用）
  const itemDialogVisible = ref(false);
  const itemSaving = ref(false);
  const itemDialogTitle = ref('添加字典项');
  const editingIndex = ref<number>(-1);
  const itemFormRef = ref();

  const buildEmptyForm = (): DictSaveItem => ({
    dataType: categoryDataType.value,
    dataCode: '',
    dataName: '',
    dataValue: '',
    dataTags: '',
    universalStandardCode: '',
    remark: '',
    sort: 1,
    status: true,
  });
  const itemForm = ref<DictSaveItem>(buildEmptyForm());

  // 数据标签：SelectCreate 用逗号分隔，后端用 | 分隔，这里做转换
  const dataTagsModel = computed<string>({
    get: () =>
      (itemForm.value.dataTags || '')
        .split('|')
        .map((t) => t.trim())
        .filter(Boolean)
        .join(','),
    set: (val: string) => {
      itemForm.value.dataTags = val
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .join('|');
    },
  });

  const openAddDialog = () => {
    editingIndex.value = -1;
    itemDialogTitle.value = '添加字典项';
    itemForm.value = buildEmptyForm();
    itemDialogVisible.value = true;
  };

  const openEditDialog = (index: number) => {
    editingIndex.value = index;
    itemDialogTitle.value = '编辑字典项';
    const r = rows.value[index];
    itemForm.value = { ...r };
    itemDialogVisible.value = true;
  };

  const closeItemDialog = () => {
    itemDialogVisible.value = false;
  };

  const confirmItemDialog = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 的是表单值（Arco 时代是 undefined），
    // 所以只能用 try/catch 判断校验失败，不能判断返回值真假。
    try {
      await itemFormRef.value?.validate();
    } catch {
      return;
    }
    if (editingIndex.value >= 0) {
      // 编辑：保留原 rowKey
      const oldRowKey = rows.value[editingIndex.value].rowKey;
      rows.value[editingIndex.value] = { ...itemForm.value, rowKey: oldRowKey };
    } else {
      // 新增
      rows.value.push({ ...itemForm.value, rowKey: `row-${(rowSeq += 1)}` });
    }
    Message.success(editingIndex.value >= 0 ? '已更新' : '已添加，可继续添加或保存全部');
    itemDialogVisible.value = false;
  };

  // 整体提交前的校验
  const validate = (): string | null => {
    if (!rows.value.length) return '请至少添加一条字典项';
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) {
      Message.warning(error);
      return;
    }
    // 类型编码缺失时后端必然拒绝（DictBatchSaveDTO/DictSaveDTO 均要求非空），这里提前失败并给出可操作提示
    if (!categoryDataType.value) {
      Message.warning('未获取到字典类型，请先在筛选里选择具体类型');
      return;
    }
    saving.value = true;
    try {
      const ok = await batchSaveDict({
        dataType: categoryDataType.value,
        dictList: rows.value.map(({ rowKey: _k, ...rest }) => rest),
      });
      if (ok) {
        Message.success(`批量保存成功，共 ${rows.value.length} 项`);
        emit('update:open', false);
        emit('success');
      }
    } finally {
      saving.value = false;
    }
  };

  const handleCancel = () => emit('update:open', false);
</script>

<style lang="less" scoped>
  .batch-dict-category {
    margin-bottom: 12px;
    padding: 12px 16px;
    background: var(--sp-color-fill-subtle);
    border-radius: 4px;
  }

  .batch-dict-toolbar {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
  }

  .batch-dict-table {
  }
</style>
