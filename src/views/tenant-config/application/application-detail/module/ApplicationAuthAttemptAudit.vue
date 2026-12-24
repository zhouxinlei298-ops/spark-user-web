<template>
  <section class="application-auth-attempt-audit">
    <div class="section-heading">
      <div>
        <h3>认证尝试记录</h3>
        <SpATypographyText>记录客户端认证和资源拥有者凭据认证结果；用户标识以摘要形式存储。</SpATypographyText>
      </div>
    </div>
    <SpQueryForm
      v-model="queryParam"
      :config="queryFormConfig"
      reset-trigger-search
      storage-key="sp-query-form:collapsed:application-auth-attempt-audit"
      @event="handleQueryEvent"
    />
    <SpATable
      :data-source="records"
      :loading="Boolean(loading)"
      :pagination="pagination"
      :columns="migratedTableColumns5"
      @change="changePage"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_1_1'">
          {{ attemptTypeLabel(record.attemptType) }}
        </template>
      </template>
    </SpATable>
  </section>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import type { FormRecord } from '@sparkzxl/shared-types';
  import { pageApplicationAuthAttempts } from '@/api/application';
  import { ApplicationAuthAttemptType, type ApplicationAuthAttemptView } from '@/types/application';
  import { booleanSelectOptions, toOptionalBoolean, type SelectBooleanValue } from '@/utils/select-boolean';

  const migratedTableColumns5 = [
    {
      title: '时间',
      dataIndex: 'occurredAt',
      width: 180,
      key: 'column_0_1',
    },
    {
      title: '认证类型',
      width: 240,
      key: 'column_1_1',
    },
    {
      title: '标识类型',
      dataIndex: 'identifierType',
      width: 240,
      key: 'column_2_2',
    },
    {
      title: '标识值',
      dataIndex: 'identifier',
      key: 'column_3_2',
    },
    {
      title: '结果',
      width: 120,
      key: 'column_4_2',
    },
  ] as any[];

  const props = defineProps<{ data: string; open: boolean }>();
  const attemptTypeOptions: Array<{ label: string; value: ApplicationAuthAttemptType }> = [
    { label: '客户端认证', value: ApplicationAuthAttemptType.CLIENT_AUTH },
    { label: '资源拥有者凭据认证', value: ApplicationAuthAttemptType.RESOURCE_OWNER_CREDENTIAL },
  ];
  const resultOptions = booleanSelectOptions('成功', '失败');
  const queryParam = ref<{ attemptType?: ApplicationAuthAttemptType; success?: SelectBooleanValue }>({});
  const queryFormConfig = {
    fieldList: [
      { fieldCode: 'attemptType', fieldName: '认证类型', fieldType: 'select', datasource: { type: 'local', data: attemptTypeOptions } },
      { fieldCode: 'success', fieldName: '结果', fieldType: 'select', datasource: { type: 'local', data: resultOptions } },
    ],
    buttonList: [
      { method: 'search', label: '查询', eventType: 'query', intent: 'primary', icon: 'search' },
      { method: 'reset', label: '重置', eventType: 'reset', icon: 'refresh' },
    ],
  } as unknown as FormRecord;
  const loading = ref(false);
  const records = ref<ApplicationAuthAttemptView[]>([]);
  const page = ref({ current: 1, pageSize: 10, total: 0 });
  const pagination = computed(() => ({ ...page.value, showTotal: (total: number) => `共 ${total} 条` }));
  const attemptTypeLabel = (value: ApplicationAuthAttemptType) =>
    value === ApplicationAuthAttemptType.RESOURCE_OWNER_CREDENTIAL ? '资源拥有者凭据认证' : '客户端认证';
  const load = async () => {
    if (!props.open || !props.data) return;
    loading.value = true;
    try {
      const result = await pageApplicationAuthAttempts(
        { current: page.value.current, size: page.value.pageSize },
        {
          appId: props.data,
          attemptType: queryParam.value.attemptType,
          success: toOptionalBoolean(queryParam.value.success),
        },
      );
      records.value = result.records || [];
      page.value.total = Number(result.total || 0);
    } finally {
      loading.value = false;
    }
  };
  const changePage = (pager: any) => {
    page.value.current = pager?.current || 1;
    load();
  };
  const handleQueryEvent = () => {
    page.value.current = 1;
    load();
  };
  watch(
    () => [props.open, props.data],
    () => {
      page.value.current = 1;
      load();
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .application-auth-attempt-audit {
    margin-top: 28px;
    padding-top: 20px;
    border-top: 1px solid var(--sp-color-border-default);
  }
  .section-heading {
    margin-bottom: 16px;
  }
  .section-heading h3 {
    margin: 0 0 4px;
    font-size: 16px;
    font-weight: 500;
  }
</style>
