<template>
  <SpAModal
    v-model:open="modalVisible"
    centered
    :width="720"
    :title="isEdit ? '编辑字段' : '新建字段'"
    ok-text="保存"
    cancel-text="取消"
    :confirm-loading="saving"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <SpAForm ref="formRef" :model="form" layout="vertical">
      <SpARow :gutter="24">
        <SpACol :span="12">
          <SpAFormItem name="fieldCode" label="字段Code" :rules="fieldCodeRules">
            <SpAInput
              v-model:value="form.fieldCode"
              :max-length="50"
              allow-clear
              :disabled="isEdit"
              placeholder="字母开头，可含数字、下划线"
            />
            <template #extra>字段Code是扩展属性的存储键，创建后不可修改。</template>
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem
            name="fieldName"
            label="字段名称"
            :rules="[
              { required: true, whitespace: true, message: '请输入字段名称' },
              { max: 255, message: '字段名称不能超过 255 个字符' },
            ]"
          >
            <SpAInput v-model:value="form.fieldName" :max-length="255" allow-clear placeholder="属性存储使用的名称，同时作为表单标签" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="fieldType" label="数据类型" :rules="[{ required: true, message: '请选择数据类型' }]">
            <SpASelect v-model:value="form.fieldType" :options="fieldTypeOptions" placeholder="请选择数据类型" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="dataSource" label="数据来源">
            <SpASelect v-model:value="form.dataSource" :options="dataSourceOptions" allow-clear placeholder="可选" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="defaultValue" label="默认值" :rules="defaultValueRules">
            <SpAInput v-model:value="form.defaultValue" :max-length="255" allow-clear placeholder="数值类型时必须为数字" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="24">
          <SpAFormItem name="patternRegexp" label="正则表达式" :rules="patternRules">
            <SpATextarea
              v-model:value="form.patternRegexp"
              :max-length="255"
              :rows="3"
              placeholder="可选，占满一行便于查看长表达式；保存前会校验合法性"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="6">
          <SpAFormItem name="isVisible" label="表单可见" :rules="booleanRules('请选择表单可见')">
            <SpASwitch v-model:checked="form.isVisible" checked-children="可见" un-checked-children="隐藏" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="6">
          <SpAFormItem name="isUnique" label="取值唯一" :rules="booleanRules('请选择取值唯一')">
            <SpASwitch v-model:checked="form.isUnique" checked-children="唯一" un-checked-children="可重复" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="6">
          <SpAFormItem name="allowEdit" label="允许修改" :rules="booleanRules('请选择允许修改')">
            <SpASwitch v-model:checked="form.allowEdit" checked-children="可改" un-checked-children="只读" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="6">
          <SpAFormItem name="allowNull" label="允许留空" :rules="booleanRules('请选择允许留空')">
            <SpASwitch v-model:checked="form.allowNull" checked-children="可留空" un-checked-children="必填" />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import { save, update } from '@/api/template-field';
  import { listByDataTypes, type DictVO } from '@/api/dict';

  interface FieldForm {
    id?: number;
    templateCode: string;
    fieldCode: string;
    fieldName: string;
    fieldType?: string;
    dataSource?: string;
    defaultValue: string;
    patternRegexp: string;
    isVisible: boolean;
    isUnique: boolean;
    allowEdit: boolean;
    allowNull: boolean;
  }

  const props = defineProps({
    open: { type: Boolean, required: true },
    data: { type: Object as () => Record<string, any>, required: false, default: () => ({}) },
  });
  const emit = defineEmits(['event']);

  const NUMERIC_FIELD_TYPES = ['NUM', 'MONEY', 'FLOAT'];
  const NUMERIC_PATTERN = /^-?\d+(\.\d+)?$/;
  const FIELD_CODE_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;

  const modalVisible = ref(props.open);
  const formRef = ref();
  const saving = ref(false);
  const fieldTypeList = ref<DictVO[]>([]);

  const empty = (): FieldForm => ({
    templateCode: '',
    fieldCode: '',
    fieldName: '',
    fieldType: undefined,
    dataSource: undefined,
    defaultValue: '',
    patternRegexp: '',
    isVisible: true,
    isUnique: false,
    allowEdit: true,
    allowNull: true,
  });

  const form = ref<FieldForm>(empty());
  const isEdit = computed(() => !!form.value.id);

  const fieldCodeRules = [
    { required: true, whitespace: true, message: '请输入字段Code' },
    { max: 50, message: '字段Code不能超过 50 个字符' },
    { pattern: FIELD_CODE_PATTERN, message: '仅允许字母开头，包含字母、数字、下划线' },
  ];

  // 开关的取值恒为布尔，required 用于标记必填星号并兜底未初始化（undefined）的情况
  const booleanRules = (message: string) => [{ required: true, type: 'boolean' as const, message }];

  const defaultValueRules = [
    { max: 255, message: '默认值不能超过 255 个字符' },
    {
      validator: (_rule: unknown, value: string) => {
        if (value && NUMERIC_FIELD_TYPES.includes(form.value.fieldType || '') && !NUMERIC_PATTERN.test(value)) {
          return Promise.reject(new Error('数据类型为数字/金额/浮点时，默认值必须是数字'));
        }
        return Promise.resolve();
      },
    },
  ];

  function compileRegex(value: string): RegExp {
    return new RegExp(value);
  }

  const patternRules = [
    { max: 255, message: '正则表达式不能超过 255 个字符' },
    {
      validator: (_rule: unknown, value: string) => {
        if (!value) {
          return Promise.resolve();
        }
        try {
          compileRegex(value);
          return Promise.resolve();
        } catch {
          return Promise.reject(new Error('正则表达式语法不合法'));
        }
      },
    },
  ];

  const fieldTypeOptions = computed(() =>
    fieldTypeList.value.map((item) => ({ value: item.dataCode || item.dataValue, label: item.dataName })),
  );

  const dataSourceOptions = [
    { value: 'dict', label: '数据字典' },
    { value: 'fill', label: '页面输入' },
    { value: 'area', label: '地区' },
  ];

  const loadFieldTypeOptions = async () => {
    if (fieldTypeList.value.length > 0) return;
    try {
      const data = await listByDataTypes(['fieldType']);
      fieldTypeList.value = data?.fieldType || [];
    } catch {
      // 请求层负责展示后端错误；下拉为空时保存会被服务端类型校验拦截
    }
  };

  watch(
    () => props.open,
    (open) => {
      modalVisible.value = open;
      if (open) {
        const source = props.data || {};
        form.value = {
          id: source.id,
          templateCode: source.templateCode || '',
          fieldCode: source.fieldCode || '',
          fieldName: source.fieldName || '',
          fieldType: source.fieldType || undefined,
          dataSource: source.dataSource || undefined,
          defaultValue: source.defaultValue || '',
          patternRegexp: source.patternRegexp || '',
          isVisible: source.isVisible !== false,
          isUnique: source.isUnique === true,
          allowEdit: source.allowEdit !== false,
          allowNull: source.allowNull !== false,
        };
        formRef.value?.clearValidate();
        loadFieldTypeOptions();
      }
    },
  );

  function handleClose() {
    modalVisible.value = false;
    emit('event', 'close');
  }

  async function handleBeforeOk() {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    saving.value = true;
    try {
      const payload = { ...form.value, templateCode: props.data?.templateCode || form.value.templateCode };
      if (form.value.id) {
        await update(payload);
      } else {
        await save(payload);
      }
      Message.success('保存成功');
      modalVisible.value = false;
      emit('event', 'success');
    } catch {
      // 请求层负责展示后端错误
    } finally {
      saving.value = false;
    }
  }
</script>
