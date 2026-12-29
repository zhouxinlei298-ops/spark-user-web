<template>
  <SpAForm
    ref="ruleForm"
    v-model="formModelSafe"
    :model="formModelSafe"
    :label-col="{ span: 8 }"
    :wrapper-col="{ span: 16 }"
    label-align="end"
  >
    <span v-if="visibleFields.length === 0" style="text-align: center">暂无扩展属性配置</span>
    <SpARow v-else :gutter="16" justify="start">
      <SpACol v-for="item in visibleFields" :key="item?.fieldCode" :span="12">
        <SpAFormItem
          :key="item.fieldCode"
          :label="fieldLabel(item)"
          :colon="fieldLabel(item).length > 0"
          :name="item.fieldCode"
          :rules="fieldRules(item)"
        >
          <!-- 只读态直接回显取值，避免依赖各控件差异化的 disabled 支持 -->
          <span v-if="item.allowEdit === false" class="readonly-value">{{ readonlyText(item) }}</span>
          <SpAInput v-else-if="item.fieldType === 'TXT'" v-model:value="formModelSafe[item.fieldCode]" type="text" class="edit-form-item" />
          <SpADatePicker
            v-else-if="item.fieldType === 'DATE' || item.fieldType === 'DATE_TIME'"
            v-model:value="formModelSafe[item.fieldCode]"
            style="width: 100%"
            value-format="YYYY-MM-DD HH:mm:ss"
            :show-time="item.fieldType === 'DATE_TIME'"
          />
          <SpNumber v-else-if="isNumericType(item)" v-model="formModelSafe[item.fieldCode]" />
          <SpAceEditor
            v-else-if="item.fieldType === 'JSON' || item.fieldType === 'JSON_LIST'"
            v-model="formModelSafe[item.fieldCode]"
            lang="json"
          />
          <SpAInput v-else v-model:value="formModelSafe[item.fieldCode]" type="text" class="edit-form-item" />
        </SpAFormItem>
      </SpACol>
    </SpARow>
  </SpAForm>
</template>

<script lang="ts" setup>
  import { ref, computed, watch } from 'vue';
  import type { FormInstance } from 'antdv-next';
  import { getTemplateFieldList } from '@/api/template';
  import { object2Map } from '@sparkzxl/ui-components';

  const ruleForm = ref<FormInstance>();

  const formModel = defineModel({ type: [Object, null], required: true });

  // 确保 formModel 永远不是 null（Form 不接受 null）
  const formModelSafe = computed(() => {
    return formModel.value || {};
  });

  const props = defineProps({
    modelValue: {
      type: [Object, null],
      required: true,
      default: () => {
        return {};
      },
    },
    /** 扩展属性主体类型编码（user/role/organization/menu/station），与服务端 AttributeSubjectType 一致 */
    type: {
      type: String,
      required: true,
      default: () => '',
    },
    initKey: {
      type: Number,
      default: 0,
    },
  });

  // 初始化（含异步模板字段加载后的模型规范化）完成时通知父组件；
  // 父组件可用它记录「干净状态」基线，本组件会在该时点整体改写模型值。
  const emit = defineEmits<{ initialized: [] }>();

  defineExpose({
    /** 供保存侧在提交前校验必填/正则规则，失败时滚动聚焦由调用方处理。 */
    validate: () => ruleForm.value?.validate(),
  });

  const NUMERIC_FIELD_TYPES = ['NUM', 'MONEY', 'FLOAT'];
  const JSON_FIELD_TYPES = ['JSON', 'JSON_LIST'];

  const templateFieldData: { [key: string]: any } = ref([]);
  const isInitializing = ref(false); // 防止循环初始化的标志位

  /** 表单可见（isVisible=false 的字段仅存储不渲染） */
  const visibleFields = computed(() => templateFieldData.value.filter((item: any) => item.isVisible !== false));

  const fieldLabel = (item: any) => item.displayName || item.fieldName || item.fieldCode || '';

  const isNumericType = (item: any) => NUMERIC_FIELD_TYPES.includes(item.fieldType);

  const readonlyText = (item: any) => {
    const value = formModelSafe.value?.[item.fieldCode];
    return value === undefined || value === null || value === '' ? item.defaultValue || '-' : value;
  };

  /** 必填（allowNull=false）与正则（patternRegexp）字段级规则，保存侧由服务端二次强制 */
  const fieldRules = (item: any) => {
    const label = fieldLabel(item);
    const rules: Array<Record<string, unknown>> = [];
    if (item.allowNull === false) {
      rules.push({ required: true, whitespace: true, message: `请输入${label}` });
    }
    if (item.patternRegexp) {
      try {
        const compiled = new RegExp(item.patternRegexp);
        rules.push({ pattern: compiled, message: `${label}格式不正确` });
      } catch {
        // 管理端配置了非法正则时跳过前端规则，保存侧服务端会拦截
      }
    }
    return rules;
  };

  const getFormModelData = () => {
    return formModel.value === undefined || formModel.value === null ? {} : formModel.value;
  };

  const isJsonType = (fieldType: string) => JSON_FIELD_TYPES.includes(fieldType);

  /** 仅加载字段 schema：新建场景插槽 data 为 null，schema 必须与模型值解耦加载 */
  const loadSchema = async () => {
    if (!props.type) {
      templateFieldData.value = [];
      return;
    }
    templateFieldData.value = (await getTemplateFieldList({ templateCode: props.type })) || [];
  };

  watch(() => props.type, loadSchema, { immediate: true });

  const initFormTemplateData = async (templateCode: string) => {
    if (templateCode === '' || templateCode == null) {
      templateFieldData.value = [];
      return;
    }
    await loadSchema();
    const formField: { [key: string]: any } = {};
    const dataMap = object2Map(getFormModelData());
    templateFieldData.value.forEach((field: any) => {
      const newValue = dataMap.get(field.fieldCode);
      const hasValue = newValue !== undefined && newValue !== null && newValue !== '';
      if (isJsonType(field.fieldType)) {
        // JSON 类型编辑器需要字符串；已有值时美化格式，缺省回落字段默认值
        if (hasValue) {
          if (typeof newValue === 'string') {
            try {
              formField[field.fieldCode] = JSON.stringify(JSON.parse(newValue), null, 2);
            } catch {
              formField[field.fieldCode] = newValue;
            }
          } else {
            formField[field.fieldCode] = JSON.stringify(newValue, null, 2);
          }
        } else {
          formField[field.fieldCode] = field.defaultValue || '';
        }
      } else {
        formField[field.fieldCode] = hasValue ? newValue : field.defaultValue || null;
      }
    });
    // 只在初始化时更新 formModel，避免循环
    if (isInitializing.value) {
      formModel.value = formField;
    }
  };

  const initFormData = async (data: any) => {
    if (data === undefined || data === null) {
      return;
    }
    isInitializing.value = true;
    try {
      formModel.value = data;
      await initFormTemplateData(props.type);
    } finally {
      isInitializing.value = false;
      emit('initialized');
    }
  };

  watch(
    () => props.modelValue,
    (newValue) => {
      // EditForm 打开时：有新数据才初始化
      if (newValue && !isInitializing.value) {
        initFormData(newValue);
      }
    },
    {
      immediate: true,
    },
  );

  watch(
    () => props.initKey,
    (newKey) => {
      // initKey 变化时，主动触发初始化（使用当前 modelValue）
      if (newKey > 0 && props.modelValue && !isInitializing.value) {
        initFormData(props.modelValue);
      }
    },
  );
</script>

<style scoped lang="less">
  .readonly-value {
    display: inline-block;
    width: 100%;
    padding: 4px 0;
  }
</style>
