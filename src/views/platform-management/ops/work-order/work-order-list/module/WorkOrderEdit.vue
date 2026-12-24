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
    <div :style="{ maxHeight: modalSize.modalHeight, padding: '20px', overflowY: 'auto' }">
      <SpAForm ref="formRef" :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
        <SpARow :gutter="16" justify="start">
          <SpACol :span="24">
            <SpAFormItem name="orderDataBase" label="工单数据库" required>
              <SpSelectDS v-model="formModel.orderDataBase" :datasource="datasourceDataSource" placeholder="请选择工单数据库" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpAFormItem name="templateId" label="工单模板" required>
              <SpASelect
                v-model:value="formModel.templateId"
                placeholder="请选择工单模板"
                show-search
                :loading="templateLoading"
                :options="templateOptions"
                @change="handleTemplateChange"
              />
            </SpAFormItem>
          </SpACol>
          <template v-if="fieldList.length > 0">
            <SpACol :span="24">
              <SpADivider title-placement="left">字段填写</SpADivider>
            </SpACol>
            <SpACol v-for="field in sortedFieldList" :key="field.fieldCode" :span="24">
              <SpAFormItem :required="field.isRequired">
                <template #label>
                  {{ field.fieldName }}
                  <SpATag :color="fieldRoleColorMap[field.fieldRole]" style="margin-left: 4px; vertical-align: middle">
                    {{ fieldRoleLabelMap[field.fieldRole] || field.fieldRole }}
                  </SpATag>
                </template>
                <SpAInput
                  v-if="field.fieldValueType === 'STRING'"
                  v-model:value="fieldValueMap[field.fieldCode]"
                  :placeholder="field.defaultValue || '请输入字段值，多个逗号分割'"
                />
                <SpAInputNumber
                  v-else-if="field.fieldValueType === 'NUMBER'"
                  v-model:value="fieldValueMap[field.fieldCode]"
                  :placeholder="field.defaultValue || '请输入数字'"
                  style="width: 100%"
                />
                <SpADatePicker
                  v-else-if="field.fieldValueType === 'DATE'"
                  v-model:value="fieldValueMap[field.fieldCode]"
                  :placeholder="field.defaultValue || '请选择日期'"
                  style="width: 100%"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                />
              </SpAFormItem>
            </SpACol>
          </template>
          <SpACol :span="24">
            <SpAFormItem name="orderRemark" label="工单说明">
              <SpATextarea
                v-model:value="formModel.orderRemark"
                placeholder="请输入工单说明"
                max-length="4000"
                allow-clear
                show-count
                :auto-size="{ minRows: 2, maxRows: 4 }"
              />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </SpAForm>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import type { FormInstance } from 'antdv-next';
  import { message as Message } from 'antdv-next';
  import dayjs, { type Dayjs } from 'dayjs';
  import { save, update, getTemplateList, getTemplateFieldList } from '@/api/work-order';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  const generateFormModel = () => {
    return {
      id: null,
      orderNo: null,
      templateId: null,
      orderDataBase: null,
      orderRemark: null,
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
  const modalVisible = ref(false);
  const modalSize = ref({
    modalWith: '800px',
    modalHeight: '600px',
  });

  const templateList = ref<any[]>([]);
  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const templateOptions = computed(() => templateList.value.map((item: any) => ({ value: item.id, label: item.name })));
  const fieldList = ref<any[]>([]);
  const fieldValueMap = reactive<Record<string, any>>({});
  const templateLoading = ref(false);
  const fieldLoading = ref(false);

  const sortedFieldList = computed(() => {
    return [...fieldList.value].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  });

  const fieldRoleLabelMap: Record<string, string> = {
    WHERE: '条件',
    SET: '更新值',
    COLUMN: '插入列',
  };

  const fieldRoleColorMap: Record<string, string> = {
    WHERE: 'blue',
    SET: 'success',
    COLUMN: 'orange',
  };

  const datasourceDataSource = ref(
    dataSourceManager.createHttpSource(
      {
        url: '/admin/datasource-config/list',
        parameter: { status: true },
        method: 'post',
      },
      {
        convert: '{"key":"id","label":"name","value":"code"}',
      },
    ),
  );

  const modalWith = () => {
    const { innerWidth, innerHeight } = window;
    let computeWidth: string = `${innerWidth * 0.7}px`;
    if (innerWidth > 800) {
      computeWidth = `800px`;
    }
    let computeHeight: string = `${innerHeight * 0.6}px`;
    if (innerHeight > 600) {
      computeHeight = `600px`;
    }
    modalSize.value = {
      modalWith: computeWidth,
      modalHeight: computeHeight,
    };
  };
  modalWith();

  // 加载工单模板列表
  const loadTemplateList = async () => {
    templateLoading.value = true;
    try {
      const data = await getTemplateList({ status: true });
      templateList.value = data || [];
    } catch (_error) {
      Message.error('加载工单模板列表失败');
    } finally {
      templateLoading.value = false;
    }
  };

  // 加载工单字段列表
  const loadFieldList = async (templateId: any) => {
    if (!templateId) {
      fieldList.value = [];
      Object.keys(fieldValueMap).forEach((key) => delete fieldValueMap[key]);
      return;
    }
    fieldLoading.value = true;
    try {
      const data = await getTemplateFieldList({ templateId, status: true });
      fieldList.value = data || [];
      // 清空之前的值
      Object.keys(fieldValueMap).forEach((key) => delete fieldValueMap[key]);
      // 用默认值初始化
      fieldList.value.forEach((field) => {
        if (field.defaultValue) {
          fieldValueMap[field.fieldCode] = field.defaultValue;
        }
      });
    } catch (_error) {
      Message.error('加载工单字段列表失败');
    } finally {
      fieldLoading.value = false;
    }
  };

  // 工单模板变化时，重新加载工单字段列表
  const handleTemplateChange = (value: any) => {
    loadFieldList(value);
  };

  const initFormModel = async (data: any) => {
    await loadTemplateList();
    if (data.id !== undefined && data.id !== null) {
      formModel.value = {
        id: data.id,
        orderNo: data.orderNo,
        templateId: data.templateId,
        orderDataBase: data.orderDataBase,
        orderRemark: data.orderRemark,
      };
      // 加载字段列表
      if (data.templateId) {
        await loadFieldList(data.templateId);
        // 从已有 fieldValues 回填
        if (data.fieldValues && Array.isArray(data.fieldValues)) {
          data.fieldValues.forEach((fv: any) => {
            fieldValueMap[fv.fieldCode] = fv.fieldValue;
          });
        }
      }
    } else {
      formModel.value = generateFormModel();
      fieldList.value = [];
      Object.keys(fieldValueMap).forEach((key) => delete fieldValueMap[key]);
    }
  };

  const reset = () => {
    formRef.value?.resetFields();
    formRef.value?.clearValidate();
    formModel.value = generateFormModel();
    fieldList.value = [];
    Object.keys(fieldValueMap).forEach((key) => delete fieldValueMap[key]);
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
    // 校验必填字段
    const emptyRequired = sortedFieldList.value.find(
      (field) =>
        field.isRequired &&
        (fieldValueMap[field.fieldCode] === undefined || fieldValueMap[field.fieldCode] === null || fieldValueMap[field.fieldCode] === ''),
    );
    if (emptyRequired) {
      Message.warning(`必填字段未填: ${emptyRequired.fieldName}`);
      return;
    }
    try {
      // 组装 fieldValues
      const fieldValues = fieldList.value.map((field) => {
        let fieldValue = fieldValueMap[field.fieldCode];
        // 日期类型格式化：AntDV 的 DatePicker 用 Dayjs，配了 value-format 后模型里是字符串；
        // 这里再兜一层 Dayjs / Date，避免历史值或未配 value-format 的字段把英文长日期串提交给后端。
        if (field.fieldValueType === 'DATE' && fieldValue) {
          if (typeof fieldValue !== 'string') fieldValue = dayjs(fieldValue as Dayjs).format('YYYY-MM-DD');
        }
        return {
          fieldCode: field.fieldCode,
          fieldName: field.fieldName,
          fieldValue: fieldValue !== undefined && fieldValue !== null ? String(fieldValue) : '',
        };
      });
      const submitData = {
        id: formModel.value.id,
        orderDataBase: formModel.value.orderDataBase,
        templateId: formModel.value.templateId,
        orderRemark: formModel.value.orderRemark,
        fieldValues,
      };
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
