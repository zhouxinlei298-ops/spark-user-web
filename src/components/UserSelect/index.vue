<template>
  <SpEntityPicker
    :model-value="modelValue"
    title="选择用户"
    button-text="选择用户"
    :placeholder="placeholder || '请选择用户'"
    multiple
    icon=""
    :query-defaults="queryDefaults"
    :query-form-config="queryFormConfig"
    :columns="columns"
    :request="requestUsers"
    :display-formatter="formatDisplay"
    error-message="获取用户列表失败"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #icon>
      <SpIcon name="icon-user" />
    </template>
  </SpEntityPicker>
</template>

<script lang="ts" setup>
  import {
    SpEntityPicker,
    type EntityPickerColumn,
    type EntityPickerRequestContext,
    type EntityPickerValue,
    type FormRecord,
  } from '@sparkzxl/ui-components';

  import { page as userPage } from '@/api/user';

  defineOptions({ name: 'UserSelect' });

  defineProps<{
    modelValue?: EntityPickerValue[];
    placeholder?: string;
  }>();

  const emit = defineEmits<{
    (event: 'update:modelValue', value: EntityPickerValue[] | EntityPickerValue | null): void;
  }>();

  const queryDefaults = {
    username: '',
    name: '',
    status: true,
  };

  const queryFormConfig: FormRecord = {
    ref: 'queryForm',
    fieldList: [
      {
        fieldCode: 'username',
        fieldName: '账号',
        description: '请输入账号',
        fieldType: 'text',
        required: false,
      },
      {
        fieldCode: 'name',
        fieldName: '用户姓名',
        description: '请输入用户姓名',
        fieldType: 'text',
        required: false,
      },
    ],
    buttonList: [
      {
        type: 'primary',
        eventType: 'query',
        method: 'search',
        label: '查询',
        icon: 'search',
      },
      {
        method: 'reset',
        eventType: 'custom',
        icon: 'refresh',
        label: '重置',
      },
    ],
  };

  const columns: EntityPickerColumn[] = [
    { title: '账号', dataIndex: 'username', width: 200 },
    { title: '姓名', dataIndex: 'name' },
    { title: '手机号', dataIndex: 'phoneNumber', width: 150 },
    { title: '创建时间', dataIndex: 'createdAt', width: 200 },
  ];

  async function requestUsers({ page, query }: EntityPickerRequestContext) {
    const pageData = await userPage({ current: page.current, size: page.size }, query);
    return {
      records: pageData.records,
      total: pageData.total,
    };
  }

  function formatDisplay(selected: EntityPickerValue[]) {
    return `已选择 ${selected.length} 位用户`;
  }
</script>
