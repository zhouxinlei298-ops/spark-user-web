<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="modalSize.modalWith"
    :title="title"
    ok-text="确定"
    cancel-text="关闭"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <div class="general-container" :style="{ maxHeight: modalSize.modalHeight }">
      <SpACard variant="borderless">
        <SpAForm ref="formRef" :model="formModel" :rules="formRules" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
          <SpARow :gutter="16" justify="start">
            <SpACol :span="24">
              <SpAFormItem name="code" label="模板编码" required>
                <SpAInput v-model:value="formModel.code" placeholder="请输入模板编码" />
              </SpAFormItem>
            </SpACol>
            <SpACol :span="24">
              <SpAFormItem name="name" label="模板名称" required>
                <SpAInput v-model:value="formModel.name" placeholder="请输入模板名称" />
              </SpAFormItem>
            </SpACol>
            <SpACol :span="24">
              <SpAFormItem name="operationType" label="操作类型" required>
                <SpASelect v-model:value="formModel.operationType" placeholder="请选择操作类型" :options="OPERATION_TYPE_OPTIONS" />
              </SpAFormItem>
            </SpACol>
            <SpACol :span="24">
              <SpAFormItem name="sqlMode" label="SQL模式" required>
                <SpASelect
                  v-model:value="formModel.sqlMode"
                  placeholder="请选择SQL模式"
                  :options="SQL_MODE_OPTIONS"
                  @change="handleSqlModeChange"
                />
              </SpAFormItem>
            </SpACol>
            <SpACol v-if="formModel.sqlMode === 'STRUCTURED'" :span="24">
              <SpAFormItem name="tableName" label="目标表名" required>
                <SpAInput v-model:value="formModel.tableName" placeholder="请输入目标表名（仅允许字母数字下划线）" />
              </SpAFormItem>
            </SpACol>
            <SpACol v-if="formModel.sqlMode === 'QUERY_DRIVEN'" :span="24">
              <SpAFormItem name="preQuerySql" label="前置查询SQL模板" required>
                <SpAceEditor v-model="formModel.preQuerySql" lang="sql" />
              </SpAFormItem>
            </SpACol>
            <SpACol v-if="formModel.sqlMode === 'CUSTOM' || formModel.sqlMode === 'QUERY_DRIVEN'" :span="24">
              <SpAFormItem name="content" label="模板内容" required>
                <SpAceEditor v-model="formModel.content" lang="sql" />
              </SpAFormItem>
            </SpACol>
            <SpACol :span="24">
              <SpAFormItem name="status" label="状态" required>
                <SpASwitch v-model:checked="formModel.status" :default-checked="true" />
              </SpAFormItem>
            </SpACol>
          </SpARow>
        </SpAForm>
      </SpACard>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import type { FormInstance } from 'antdv-next';
  import { message as Message } from 'antdv-next';
  import { getById, save, update } from '@/api/work-order-template';

  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const OPERATION_TYPE_OPTIONS = [
    { value: 'DELETE', label: 'DELETE - 删除' },
    { value: 'UPDATE', label: 'UPDATE - 更新' },
    { value: 'INSERT', label: 'INSERT - 新增' },
  ];

  const SQL_MODE_OPTIONS = [
    { value: 'STRUCTURED', label: 'STRUCTURED - 结构化生成' },
    { value: 'CUSTOM', label: 'CUSTOM - 自定义模板' },
    { value: 'QUERY_DRIVEN', label: 'QUERY_DRIVEN - 查询驱动' },
  ];

  const generateFormModel = () => {
    return {
      id: null,
      code: null,
      name: null,
      operationType: 'DELETE',
      sqlMode: 'CUSTOM',
      tableName: null,
      content: null,
      preQuerySql: null,
      status: true,
    };
  };

  const props = defineProps({
    title: {
      type: String,
      required: true,
      default: () => '编辑',
    },
    data: {
      type: Object,
      required: false,
      default: () => ({}),
    },
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
  });

  const emit = defineEmits(['event']);

  const formRef = ref<FormInstance>();
  const formModel: { [key: string]: any } = ref(generateFormModel());
  const modalSize = ref({
    modalWith: '800px',
    modalHeight: '600px',
  });
  const modalVisible = ref(false);

  const formRules = computed(() => {
    const rules: Record<string, any[]> = {
      code: [{ required: true, message: '请输入模板编码' }],
      name: [{ required: true, message: '请输入模板名称' }],
      operationType: [{ required: true, message: '请选择操作类型' }],
      sqlMode: [{ required: true, message: '请选择SQL模式' }],
    };
    if (formModel.value.sqlMode === 'STRUCTURED') {
      rules.tableName = [{ required: true, message: '请输入目标表名' }];
    }
    if (formModel.value.sqlMode === 'CUSTOM') {
      rules.content = [{ required: true, message: '请输入模板内容' }];
    }
    if (formModel.value.sqlMode === 'QUERY_DRIVEN') {
      rules.content = [{ required: true, message: '请输入模板内容' }];
      rules.preQuerySql = [{ required: true, message: '请输入前置查询SQL模板' }];
    }
    return rules;
  });

  const modalWith = () => {
    const { innerWidth, innerHeight } = window;
    let computeWith: string = `${innerWidth * 0.6}px`;
    if (innerWidth > 1000) {
      computeWith = `1000px`;
    }
    let computeHeight: string = `${innerHeight * 0.6}px`;
    if (innerHeight > 600) {
      computeHeight = `600px`;
    }
    modalSize.value = {
      modalWith: computeWith,
      modalHeight: computeHeight,
    };
  };

  onMounted(async () => {
    modalWith();
  });

  const handleSqlModeChange = () => {
    formModel.value.tableName = null;
    formModel.value.content = null;
    formModel.value.preQuerySql = null;
    formRef.value?.clearValidate();
  };

  const initFormModel = async (data: any) => {
    if (data.id !== undefined && data.id !== null) {
      const result = await getById({ id: data.id });
      formModel.value = {
        id: result.id,
        code: result.code,
        name: result.name,
        operationType: result.operationType || 'DELETE',
        sqlMode: result.sqlMode || 'CUSTOM',
        tableName: result.tableName || null,
        content: result.content || null,
        preQuerySql: result.preQuerySql || null,
        status: result.status,
      };
    } else {
      formModel.value = generateFormModel();
    }
  };

  const reset = () => {
    formRef.value?.resetFields();
    formRef.value?.clearValidate();
    formModel.value = generateFormModel();
  };

  const handleClose = () => {
    reset();
    emit('event', 'close');
  };

  const handleBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 校验失败则 reject；用 try/catch 判定，避免把「校验通过」当成失败。
    try {
      await formRef.value?.validate();
    } catch {
      // 表单校验失败由 Antd Form 展示字段错误。
      return;
    }
    try {
      const submitData = { ...formModel.value };
      if (submitData.sqlMode === 'STRUCTURED') {
        submitData.content = null;
        submitData.preQuerySql = null;
      } else if (submitData.sqlMode === 'CUSTOM') {
        submitData.tableName = null;
        submitData.preQuerySql = null;
      } else if (submitData.sqlMode === 'QUERY_DRIVEN') {
        submitData.tableName = null;
      }
      const data = submitData.id !== null ? await update(submitData) : await save(submitData);
      if (data) {
        Message.success('操作成功');
        handleClose();
        emit('event', 'refresh');
      } else {
        Message.error('操作失败');
      }
    } catch (error) {
      console.error('保存失败:', error);
    }
  };

  watch(
    () => props.open,
    (newValue) => {
      modalVisible.value = newValue;
      if (newValue) {
        initFormModel(props.data);
      }
    },
    {
      deep: true,
      immediate: true,
    },
  );
</script>
