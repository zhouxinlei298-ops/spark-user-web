<template>
  <SpEntityPicker
    :model-value="modelValue"
    title="选择组织"
    button-text="选择组织"
    button-size="medium"
    :placeholder="placeholder || '请选择组织'"
    :multiple="multiple"
    icon="icon-organization-select"
    :query-defaults="queryDefaults"
    :query-form-config="queryFormConfig"
    :columns="columns"
    :request="requestOrganizations"
    :display-formatter="formatDisplay"
    error-message="获取组织列表失败"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #icon>
      <SpIcon type="iconfont" icon="icon-organization-select" />
    </template>
  </SpEntityPicker>
</template>

<script lang="ts" setup>
  import {
    dataSourceManager,
    SpEntityPicker,
    type EntityPickerColumn,
    type EntityPickerRequestContext,
    type EntityPickerValue,
    type FormRecord,
  } from '@sparkzxl/ui-components';
  import { page as organizationPage } from '@/api/organization';

  defineOptions({ name: 'OrganizationSelect' });

  withDefaults(
    defineProps<{
      modelValue?: EntityPickerValue[] | EntityPickerValue | null;
      placeholder?: string;
      multiple?: boolean;
    }>(),
    {
      modelValue: undefined,
      placeholder: '请选择组织',
      multiple: false,
    },
  );

  const emit = defineEmits<{
    (event: 'update:modelValue', value: EntityPickerValue[] | EntityPickerValue | null): void;
  }>();

  const queryDefaults = {
    label: '',
    organizationType: '',
    status: true,
  };

  const organizationGroupDataSource = dataSourceManager.createHttpSource(
    {
      url: '/admin/organization-group/list',
      parameter: { excludeCodeList: ['enterprise'] },
      method: 'post',
    },
    {
      convert: '{"key":"id","label":"name","value":"code"}',
    },
  );

  const queryFormConfig: FormRecord = {
    ref: 'queryForm',
    fieldList: [
      {
        fieldCode: 'organizationType',
        fieldName: '组织类别',
        description: '请选择组织类别',
        fieldType: 'select',
        required: false,
        datasource: organizationGroupDataSource,
      },
      {
        fieldCode: 'label',
        fieldName: '组织名称',
        description: '请输入组织名称',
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
    { title: '组织类别', dataIndex: 'organizationTypeName', width: 180 },
    { title: '组织名称', dataIndex: 'label' },
    { title: '创建时间', dataIndex: 'createdAt', width: 200 },
  ];

  async function requestOrganizations({ page, query }: EntityPickerRequestContext) {
    const pageData = await organizationPage({ current: page.current, size: page.size }, query);
    return {
      records: pageData.records as unknown as Record<string, unknown>[],
      total: pageData.total,
    };
  }

  function formatDisplay(selected: EntityPickerValue[]) {
    return selected.length === 1 ? '已选择 1 个组织' : `已选择 ${selected.length} 个组织`;
  }
</script>
