<template>
  <section class="consents-section">
    <SectionHeading compact :title="translate('userSetting.security.consent.title')">
      <template #actions>
        <SpATooltip :title="translate('userSetting.security.consent.refresh')">
          <SpAButton size="small" :loading="Boolean(loading)" @click="loadConsents">
            <template #icon><SpIcon name="icon-refresh" /></template>
          </SpAButton>
        </SpATooltip>
      </template>
    </SectionHeading>
    <SpATable
      v-if="records.length"
      :data-source="records"
      :loading="Boolean(loading)"
      :pagination="false"
      size="small"
      :columns="migratedTableColumns3"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_1_1'">
          {{ formatTime(record.acceptedAt) }}
        </template>
      </template>
    </SpATable>
    <SpAEmpty v-else :description="translate('userSetting.security.consent.empty')" />
  </section>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue';

  import { translate } from '@/locale';
  import { listMyConsents, type UserConsentRecord } from '@/api/user';
  import SectionHeading from './section-heading.vue';

  const migratedTableColumns3 = [
    {
      title: translate('userSetting.security.consent.version'),
      dataIndex: 'termsVersion',
      width: 180,
      key: 'column_0_1',
    },
    {
      title: translate('userSetting.security.consent.acceptedAt'),
      width: 220,
      key: 'column_1_1',
    },
    {
      title: translate('userSetting.security.consent.status'),
      width: 120,
      key: 'column_2_2',
    },
  ] as any[];

  const records = ref<UserConsentRecord[]>([]);
  const loading = ref(false);
  const loadConsents = async () => {
    loading.value = true;
    try {
      records.value = await listMyConsents();
    } finally {
      loading.value = false;
    }
  };
  const formatTime = (value?: string) => (value ? new Date(value).toLocaleString() : '-');
  onMounted(loadConsents);
</script>

<style scoped lang="less">
  .consents-section {
    margin-bottom: 4px;
  }
</style>
