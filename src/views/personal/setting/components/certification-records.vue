<template>
  <SpACard class="general-card" :title="translate('userSetting.certification.title.record')" :styles="{ header: { border: 'none' } }">
    <SpATable v-if="renderData.length" :data-source="renderData" :columns="migratedTableColumns5">
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_2_1'">
          <p v-if="record.status === 0">
            <span class="circle"></span>
            <span>{{ translate('userSetting.certification.cell.auditing') }}</span>
          </p>
          <p v-if="record.status === 1">
            <span class="circle pass"></span>
            <span>{{ translate('userSetting.certification.cell.pass') }}</span>
          </p>
        </template>
        <template v-if="column.key === 'column_4_2'">
          <SpASpace>
            <SpAButton type="text">
              {{ translate('userSetting.certification.button.check') }}
            </SpAButton>
            <SpAButton v-if="record.status === 0" type="text">
              {{ translate('userSetting.certification.button.withdraw') }}
            </SpAButton>
          </SpASpace>
        </template>
      </template>
    </SpATable>
  </SpACard>
</template>

<script lang="ts" setup>
  import { CertificationRecord } from '@/api/user-center';
  import { translate } from '@/locale';

  const migratedTableColumns5 = [
    {
      title: translate('userSetting.certification.columns.certificationType'),
      key: 'column_0_1',
    },
    {
      title: translate('userSetting.certification.columns.certificationContent'),
      dataIndex: 'certificationContent',
      key: 'column_1_1',
    },
    {
      title: translate('userSetting.certification.columns.status'),
      key: 'column_2_1',
    },
    {
      title: translate('userSetting.certification.columns.time'),
      dataIndex: 'time',
      key: 'column_3_2',
    },
    {
      title: translate('userSetting.certification.columns.operation'),
      key: 'column_4_2',
    },
  ] as any[];

  defineProps<{
    renderData: CertificationRecord[];
  }>();
</script>
