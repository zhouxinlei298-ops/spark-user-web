<template>
  <div>
    <SpAlert
      type="info"
      :show-icon="true"
      class="table-alert"
      title="仅展示脱敏的外部 subject 和允许展示的资料；解绑会由服务端校验剩余登录方式。"
    />
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />
    <SpTable
      v-model:page-param="pageParam"
      :scrollbar="true"
      :data="bindings"
      :loading="Boolean(loading)"
      pagination
      :total="pageTotal"
      :config="tableConfig"
      @event="handleTableEvent"
    >
      <template #operation="{ record }">
        <SpAPopconfirm
          title="解绑后该第三方账号将不能用于登录，是否继续？"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          ok-text="解绑"
          @confirm="unbind(record as any)"
        >
          <SpAButton size="small" danger>解绑</SpAButton>
        </SpAPopconfirm>
      </template>
    </SpTable>
  </div>
</template>

<script lang="ts" setup>
  import type { FormRecord } from '@sparkzxl/shared-types';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';
  import type { TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import { pageSocialUserBindings, unbindSocialUser, type SocialUserBinding, type SocialUserBindingQuery } from '@/api/social-user-binding';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/social-user-binding.json';
  import { booleanSelectOptions, toOptionalBoolean, type SelectBooleanValue } from '@/utils/select-boolean';

  const { loading, setLoading } = useLoading(true);
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const bindings = ref<SocialUserBinding[]>([]);
  const pageTotal = ref(0);
  type BindingQueryForm = Omit<SocialUserBindingQuery, 'status'> & {
    status?: SelectBooleanValue;
    boundRange?: [string, string];
  };
  const queryParam = ref<BindingQueryForm>({});
  const statusOptions = booleanSelectOptions('有效', '已解绑/禁用');
  const queryFormConfig = {
    fieldList: [
      { fieldCode: 'boundUserId', fieldName: '本地用户', fieldType: 'number', description: '用户 ID' },
      { fieldCode: 'providerCode', fieldName: '供应商', fieldType: 'text', description: '供应商编码' },
      { fieldCode: 'status', fieldName: '状态', fieldType: 'select', datasource: { type: 'local', data: statusOptions } },
      { fieldCode: 'boundRange', fieldName: '绑定时间', fieldType: 'datetime_range_select' },
    ],
    buttonList: [
      { method: 'search', label: '查询', eventType: 'query', intent: 'primary', icon: 'search' },
      { method: 'reset', label: '重置', eventType: 'reset', icon: 'refresh' },
    ],
  } as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const fetchData = async () => {
    setLoading(true);
    try {
      const pageData = await pageSocialUserBindings(pageParam.value, {
        // QueryForm 对 number 字段无初始化器，未填时为 null；接口契约是可选数字，提交前归一为 undefined。
        boundUserId: queryParam.value.boundUserId ?? undefined,
        providerCode: queryParam.value.providerCode || undefined,
        // 下拉值使用 SelectDS string 模式归一后的 '1'/'0'，接口契约是 boolean，提交前显式转换。
        status: toOptionalBoolean(queryParam.value.status),
        boundFrom: queryParam.value.boundRange?.[0] || undefined,
        boundTo: queryParam.value.boundRange?.[1] || undefined,
      });
      bindings.value = pageData.records;
      pageTotal.value = Number.parseInt(pageData.total, 10);
    } finally {
      setLoading(false);
    }
  };

  const handleQueryEvent = async () => {
    pageParam.value.current = 1;
    await fetchData();
  };

  const unbind = async (binding: SocialUserBinding) => {
    await unbindSocialUser(binding.id);
    Message.success('解绑成功');
    await fetchData();
  };

  const handleTableEvent = useEventHandle({
    search: fetchData,
  });

  fetchData();
</script>

<style lang="less" scoped>
  .table-alert {
    margin-bottom: 16px;
  }
</style>
