<template>
  <SpACard title="协议同意记录" variant="borderless" class="consent-records">
    <SpASpin :spinning="Boolean(loading)" class="consent-records__spin">
      <SpATable v-if="records.length" :data-source="records" :pagination="false" size="small" :columns="migratedTableColumns2">
        <template #bodyCell="{ record, column }">
          <template v-if="column.key === 'column_1_1'">
            {{ formatTime(record.acceptedAt) }}
          </template>
        </template>
      </SpATable>
      <SpAEmpty v-else description="暂无协议同意记录" />
    </SpASpin>
  </SpACard>
</template>

<script setup lang="ts">
  import { message as Message } from 'antdv-next';
  import { ref, watch } from 'vue';
  import { getUserConsents, type UserConsentRecord } from '@/api/user';

  const migratedTableColumns2 = [
    {
      title: '协议版本',
      dataIndex: 'termsVersion',
      width: 180,
      key: 'column_0_1',
    },
    {
      title: '同意时间',
      width: 220,
      key: 'column_1_1',
    },
  ] as any[];

  const props = defineProps<{ userId?: string | number | null }>();
  const records = ref<UserConsentRecord[]>([]);
  const loading = ref(false);
  const loadRecords = async (userId?: string | number | null) => {
    if (userId === undefined || userId === null || userId === '') {
      records.value = [];
      return;
    }
    loading.value = true;
    try {
      records.value = await getUserConsents(userId);
    } catch (_error) {
      Message.error('协议同意记录加载失败');
    } finally {
      loading.value = false;
    }
  };
  const formatTime = (value?: string) => (value ? new Date(value).toLocaleString() : '-');
  watch(() => props.userId, loadRecords, { immediate: true });
</script>

<style scoped lang="less">
  .consent-records {
    margin-top: 16px;
  }
  .consent-records__spin {
    width: 100%;
    min-height: 80px;
  }
</style>
