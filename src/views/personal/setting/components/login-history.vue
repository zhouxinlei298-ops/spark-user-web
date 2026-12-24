<template>
  <section class="login-history">
    <!-- 「登录与活动 > 登录日志」的唯一内容块：分页、刷新统一交给 PTable，不再叠加"最近登录"摘要。 -->
    <SectionHeading
      compact
      :title="translate('userSetting.activity.loginLogs.title')"
      :description="translate('userSetting.activity.loginLogs.subtitle')"
    >
      <template #actions>
        <SpATooltip :title="translate('userSetting.security.loginHistory.refresh')">
          <SpAButton size="small" :loading="Boolean(loading)" @click="loadLogs">
            <template #icon><SpIcon name="icon-refresh" /></template>
          </SpAButton>
        </SpATooltip>
      </template>
    </SectionHeading>

    <SpTable
      v-model:page-param="pageParam"
      :scrollbar="true"
      :data="records"
      :loading="Boolean(loading)"
      pagination
      :total="total"
      :config="tableConfig"
      @event="handleTableEvent"
    >
      <template #loginTime="{ record }">{{ formatTime(record.loginDate) }}</template>
      <template #loginResult="{ record }">
        <SpATag :color="record.success === false ? 'red' : 'success'">
          {{ translate(record.success === false ? 'userSetting.security.loginLogs.failed' : 'userSetting.security.loginLogs.success') }}
        </SpATag>
      </template>
      <template #clientSummary="{ record }">{{ clientSummary(record as any) }}</template>
    </SpTable>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';

  import { useEventHandle } from '@sparkzxl/ui-components';
  import { translate } from '@/locale';
  import { TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { pageMyLoginLogs, type MyLoginLog } from '@/api/user-settings';
  import SectionHeading from './section-heading.vue';

  const records = ref<MyLoginLog[]>([]);
  const loading = ref(false);
  const total = ref(0);
  const pageParam = ref<PageParam>({ current: 1, size: 10 });

  const tableConfig = computed<TableRecord>(() => ({
    rowKey: 'id',
    refreshMethod: 'search',
    fieldList: [
      {
        fieldCode: 'loginDate',
        fieldName: translate('userSetting.security.loginLogs.time'),
        fieldType: 'slot',
        slotKey: 'loginTime',
        width: 180,
      },
      {
        fieldCode: 'success',
        fieldName: translate('userSetting.security.loginLogs.result'),
        fieldType: 'slot',
        slotKey: 'loginResult',
        width: 100,
        align: 'center',
      },
      {
        fieldCode: 'requestIp',
        fieldName: translate('userSetting.security.loginLogs.ip'),
        fieldType: 'text',
        width: 140,
      },
      {
        fieldCode: 'clientSummary',
        fieldName: translate('userSetting.security.loginLogs.client'),
        fieldType: 'slot',
        slotKey: 'clientSummary',
        width: 220,
      },
      {
        fieldCode: 'location',
        fieldName: translate('userSetting.security.loginLogs.location'),
        fieldType: 'text',
        width: 140,
      },
      {
        fieldCode: 'description',
        fieldName: translate('userSetting.security.loginLogs.description'),
        fieldType: 'text',
      },
    ],
    pagination: { range: [10, 20, 50] },
  }));

  const loadLogs = async () => {
    loading.value = true;
    try {
      const result = await pageMyLoginLogs({ current: pageParam.value.current, size: pageParam.value.size });
      records.value = result?.records || [];
      total.value = Number(result?.total || 0);
    } finally {
      loading.value = false;
    }
  };

  // PTable 分页切换与刷新统一走 search 事件：分页状态已由 v-model:page-param 同步后再发起查询。
  const handleTableEvent = useEventHandle({ search: loadLogs });

  const clientSummary = (record: MyLoginLog) =>
    [record.browser, record.browserVersion, record.operatingSystem].filter(Boolean).join(' · ') || '-';

  const formatTime = (value?: string) => (value ? new Date(value).toLocaleString() : '-');

  onMounted(() => loadLogs());
</script>

<style scoped lang="less">
  .login-history {
    margin-top: 0;
  }
</style>
